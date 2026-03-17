import dotenv from "dotenv";
import express from "express";
import {
  getNextId,
  getRecipes,
  getRecipesFilePath,
  titleToSlug,
  upsertSeedRecipes,
  updateRecipes
} from "./storage.js";

dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 3001;

app.use(express.json());

const asyncRoute =
  (handler) =>
  (req, res, next) =>
    Promise.resolve(handler(req, res, next)).catch(next);

function splitLines(value) {
  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(/\r?\n/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

function splitTags(value) {
  if (Array.isArray(value)) {
    return value
      .flatMap((item) => String(item).split(","))
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  if (typeof value === "string") {
    return value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);
  }

  return [];
}

function normalizeInteger(value, fallback, field, options = {}) {
  const { allowZero = false } = options;
  const numberValue = Number(value ?? fallback);

  if (!Number.isInteger(numberValue)) {
    throw new Error(`${field} must be an integer.`);
  }

  if (allowZero ? numberValue < 0 : numberValue <= 0) {
    throw new Error(
      allowZero ? `${field} cannot be negative.` : `${field} must be a positive integer.`
    );
  }

  return numberValue;
}

function normalizeOptionalImageUrl(value, fallback) {
  const trimmed = String(value ?? fallback ?? "").trim();

  if (trimmed) {
    return trimmed;
  }

  return "https://picsum.photos/seed/custom-recipe/900/600";
}

function normalizeRecipePayload(payload, fallback = {}) {
  const source = payload && typeof payload === "object" ? payload : {};

  const title = String(source.title ?? fallback.title ?? "").trim();
  const description = String(source.description ?? fallback.description ?? "").trim();
  const difficulty = String(source.difficulty ?? fallback.difficulty ?? "Easy").trim();
  const imageUrl = normalizeOptionalImageUrl(source.imageUrl, fallback.imageUrl);

  const tags = splitTags(source.tags ?? fallback.tags ?? []);
  const ingredients = splitLines(source.ingredients ?? fallback.ingredients ?? []);
  const instructions = splitLines(source.instructions ?? fallback.instructions ?? []);

  if (!title) {
    throw new Error("Title is required.");
  }

  if (!description) {
    throw new Error("Description is required.");
  }

  if (ingredients.length === 0) {
    throw new Error("Add at least one ingredient.");
  }

  if (instructions.length === 0) {
    throw new Error("Add at least one instruction step.");
  }

  return {
    title,
    description,
    imageUrl,
    prepMinutes: normalizeInteger(source.prepMinutes, fallback.prepMinutes, "Prep time"),
    cookMinutes: normalizeInteger(source.cookMinutes, fallback.cookMinutes, "Cook time", {
      allowZero: true
    }),
    servings: normalizeInteger(source.servings, fallback.servings, "Servings"),
    difficulty,
    tags,
    ingredients,
    instructions
  };
}

function buildUniqueSlug(baseTitle, recipes, ignoreId = null) {
  const baseSlug = titleToSlug(baseTitle) || `recipe-${Date.now()}`;
  let nextSlug = baseSlug;
  let counter = 1;

  while (true) {
    const exists = recipes.some(
      (recipe) => recipe.slug === nextSlug && (ignoreId === null || recipe.id !== ignoreId)
    );

    if (!exists) {
      return nextSlug;
    }

    counter += 1;
    nextSlug = `${baseSlug}-${counter}`;
  }
}

function sortRecipesByTitle(recipes) {
  return [...recipes].sort((a, b) => a.title.localeCompare(b.title));
}

function recipeMatchesSearch(recipe, term) {
  const normalizedTerm = term.toLowerCase();

  return (
    recipe.title.toLowerCase().includes(normalizedTerm) ||
    recipe.description.toLowerCase().includes(normalizedTerm) ||
    (recipe.tags || []).some((tag) => tag.toLowerCase().includes(normalizedTerm)) ||
    (recipe.ingredients || []).some((ingredient) => ingredient.toLowerCase().includes(normalizedTerm))
  );
}

app.get("/api/health", asyncRoute(async (_req, res) => {
  const recipes = await getRecipes();
  res.json({ ok: true, storage: "file", count: recipes.length, dataFile: getRecipesFilePath() });
}));

app.get("/api/recipes", asyncRoute(async (req, res) => {
  const search = String(req.query.search ?? "").trim();
  const recipes = await getRecipes();

  if (!search) {
    res.json(sortRecipesByTitle(recipes));
    return;
  }

  res.json(sortRecipesByTitle(recipes.filter((recipe) => recipeMatchesSearch(recipe, search))));
}));

app.get("/api/recipes/:id", asyncRoute(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Recipe id must be an integer." });
    return;
  }

  const recipes = await getRecipes();
  const recipe = recipes.find((item) => item.id === id);

  if (!recipe) {
    res.status(404).json({ error: "Recipe not found." });
    return;
  }

  res.json(recipe);
}));

app.post("/api/recipes", asyncRoute(async (req, res) => {
  try {
    const normalized = normalizeRecipePayload(req.body);
    const now = new Date().toISOString();
    let createdRecipe = null;

    await updateRecipes((recipes) => {
      const id = getNextId(recipes);
      const slug = buildUniqueSlug(normalized.title, recipes);

      createdRecipe = {
        id,
        slug,
        ...normalized,
        createdAt: now,
        updatedAt: now
      };

      recipes.push(createdRecipe);
      return recipes;
    });

    res.status(201).json(createdRecipe);
  } catch (error) {
    res.status(400).json({ error: error.message });
  }
}));

app.put("/api/recipes/:id", asyncRoute(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Recipe id must be an integer." });
    return;
  }

  try {
    let updatedRecipe = null;

    await updateRecipes((recipes) => {
      const index = recipes.findIndex((recipe) => recipe.id === id);

      if (index === -1) {
        const notFoundError = new Error("Recipe not found.");
        notFoundError.statusCode = 404;
        throw notFoundError;
      }

      const existing = recipes[index];
      const normalized = normalizeRecipePayload(req.body, existing);
      const slug = buildUniqueSlug(normalized.title, recipes, id);

      updatedRecipe = {
        ...existing,
        ...normalized,
        slug,
        id,
        createdAt: existing.createdAt,
        updatedAt: new Date().toISOString()
      };
      recipes[index] = updatedRecipe;

      return recipes;
    });

    res.json(updatedRecipe);
  } catch (error) {
    if (error.statusCode === 404) {
      res.status(404).json({ error: error.message });
      return;
    }

    res.status(400).json({ error: error.message });
  }
}));

app.delete("/api/recipes/:id", asyncRoute(async (req, res) => {
  const id = Number(req.params.id);

  if (!Number.isInteger(id)) {
    res.status(400).json({ error: "Recipe id must be an integer." });
    return;
  }

  try {
    await updateRecipes((recipes) => {
      const index = recipes.findIndex((recipe) => recipe.id === id);

      if (index === -1) {
        const notFoundError = new Error("Recipe not found.");
        notFoundError.statusCode = 404;
        throw notFoundError;
      }

      recipes.splice(index, 1);
      return recipes;
    });

    res.status(204).send();
  } catch (error) {
    if (error.statusCode === 404) {
      res.status(404).json({ error: error.message });
      return;
    }

    res.status(500).json({ error: "Unexpected server error." });
  }
}));

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: "Unexpected server error." });
});

upsertSeedRecipes()
  .then(() => {
    app.listen(port, () => {
      console.log(`API running at http://localhost:${port}`);
    });
  })
  .catch((error) => {
    console.error("Failed to initialize data store:", error);
    process.exit(1);
  });

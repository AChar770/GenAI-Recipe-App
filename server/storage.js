import dotenv from "dotenv";
import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { seedRecipes } from "./seedData.js";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const defaultDataDir = path.join(__dirname, "data");
const defaultDataFile = path.join(defaultDataDir, "recipes.json");

const recipesFilePath = process.env.RECIPES_FILE
  ? path.resolve(process.cwd(), process.env.RECIPES_FILE)
  : defaultDataFile;

let writeQueue = Promise.resolve();

function queueWrite(work) {
  const next = writeQueue.then(work, work);
  writeQueue = next.catch(() => {});
  return next;
}

function titleToSlug(title) {
  return String(title)
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

function normalizeSeedRecipe(recipe) {
  return {
    slug: titleToSlug(recipe.title),
    title: recipe.title,
    description: recipe.description,
    imageUrl: recipe.imageUrl,
    prepMinutes: recipe.prepMinutes,
    cookMinutes: recipe.cookMinutes,
    servings: recipe.servings,
    difficulty: recipe.difficulty,
    tags: recipe.tags,
    ingredients: recipe.ingredients,
    instructions: recipe.instructions
  };
}

function getNextId(recipes) {
  return (
    recipes.reduce((maxId, recipe) => {
      const id = Number(recipe.id);
      return Number.isInteger(id) ? Math.max(maxId, id) : maxId;
    }, 0) + 1
  );
}

function hasSeedChanged(existing, seedNormalized) {
  return (
    existing.title !== seedNormalized.title ||
    existing.description !== seedNormalized.description ||
    existing.imageUrl !== seedNormalized.imageUrl ||
    existing.prepMinutes !== seedNormalized.prepMinutes ||
    existing.cookMinutes !== seedNormalized.cookMinutes ||
    existing.servings !== seedNormalized.servings ||
    existing.difficulty !== seedNormalized.difficulty ||
    JSON.stringify(existing.tags ?? []) !== JSON.stringify(seedNormalized.tags) ||
    JSON.stringify(existing.ingredients ?? []) !== JSON.stringify(seedNormalized.ingredients) ||
    JSON.stringify(existing.instructions ?? []) !== JSON.stringify(seedNormalized.instructions)
  );
}

async function ensureDataFile() {
  await fs.mkdir(path.dirname(recipesFilePath), { recursive: true });

  try {
    await fs.access(recipesFilePath);
  } catch {
    const now = new Date().toISOString();
    const initialRecipes = seedRecipes.map((recipe, index) => ({
      id: index + 1,
      ...normalizeSeedRecipe(recipe),
      createdAt: now,
      updatedAt: now
    }));

    await fs.writeFile(recipesFilePath, JSON.stringify(initialRecipes, null, 2) + "\n", "utf8");
  }
}

async function readRecipes() {
  await ensureDataFile();
  const raw = await fs.readFile(recipesFilePath, "utf8");

  const parsed = JSON.parse(raw);

  if (Array.isArray(parsed)) {
    return parsed;
  }

  if (parsed && Array.isArray(parsed.recipes)) {
    return parsed.recipes;
  }

  throw new Error("Recipes file format is invalid. Expected an array.");
}

async function writeRecipes(recipes) {
  await fs.writeFile(recipesFilePath, JSON.stringify(recipes, null, 2) + "\n", "utf8");
}

export async function getRecipes() {
  return readRecipes();
}

export async function updateRecipes(mutator) {
  return queueWrite(async () => {
    const recipes = await readRecipes();
    const nextRecipes = await mutator([...recipes]);

    if (!Array.isArray(nextRecipes)) {
      throw new Error("Recipe update function must return an array.");
    }

    await writeRecipes(nextRecipes);
    return nextRecipes;
  });
}

export async function upsertSeedRecipes() {
  return queueWrite(async () => {
    const recipes = await readRecipes();
    const now = new Date().toISOString();
    let changed = false;
    let nextId = getNextId(recipes);

    for (const seed of seedRecipes) {
      const seedNormalized = normalizeSeedRecipe(seed);
      const index = recipes.findIndex((recipe) => recipe.slug === seedNormalized.slug);

      if (index === -1) {
        recipes.push({
          id: nextId,
          ...seedNormalized,
          createdAt: now,
          updatedAt: now
        });
        nextId += 1;
        changed = true;
        continue;
      }

      const existing = recipes[index];

      if (!hasSeedChanged(existing, seedNormalized)) {
        continue;
      }

      recipes[index] = {
        ...existing,
        ...seedNormalized,
        id: existing.id,
        slug: existing.slug || seedNormalized.slug,
        createdAt: existing.createdAt || now,
        updatedAt: now
      };
      changed = true;
    }

    if (changed) {
      await writeRecipes(recipes);
    }

    return recipes;
  });
}

export async function resetRecipesWithSeed() {
  return queueWrite(async () => {
    const now = new Date().toISOString();
    const resetRecipes = seedRecipes.map((recipe, index) => ({
      id: index + 1,
      ...normalizeSeedRecipe(recipe),
      createdAt: now,
      updatedAt: now
    }));

    await ensureDataFile();
    await writeRecipes(resetRecipes);
    return resetRecipes;
  });
}

export function getRecipesFilePath() {
  return recipesFilePath;
}

export { titleToSlug, getNextId };

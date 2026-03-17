import { resetRecipesWithSeed, upsertSeedRecipes } from "./storage.js";

const shouldReset = process.argv.includes("--reset");

async function run() {
  try {
    const recipes = shouldReset ? await resetRecipesWithSeed() : await upsertSeedRecipes();

    console.log(
      `Seed complete: ${recipes.length} recipes ${shouldReset ? "written (reset mode)" : "available"}.`
    );
  } catch (error) {
    console.error("Seed failed:", error);
    process.exitCode = 1;
  }
}

run();

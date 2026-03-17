import { useEffect, useMemo, useState } from "react";
import AddRecipeForm from "../components/AddRecipeForm";
import RecipeCard from "../components/RecipeCard";
import { createRecipe, fetchRecipes } from "../lib/api";

function RecipeListPage() {
  const [search, setSearch] = useState("");
  const [recipes, setRecipes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    const timeoutId = setTimeout(() => {
      const loadRecipes = async () => {
        setLoading(true);
        setError("");

        try {
          const data = await fetchRecipes(search);
          setRecipes(data);
        } catch (loadError) {
          setError(loadError.message);
        } finally {
          setLoading(false);
        }
      };

      loadRecipes();
    }, 250);

    return () => clearTimeout(timeoutId);
  }, [search]);

  async function handleCreateRecipe(payload) {
    const created = await createRecipe(payload);

    setRecipes((previous) => [created, ...previous]);
  }

  const resultLabel = useMemo(() => {
    if (loading) {
      return "Loading recipes...";
    }

    if (recipes.length === 1) {
      return "1 recipe found";
    }

    return `${recipes.length} recipes found`;
  }, [loading, recipes.length]);

  return (
    <section className="page-shell">
      <header className="hero">
        <div>
          <p className="eyebrow">Recipe Studio</p>
          <h1>Find your next favorite meal</h1>
          <p>
            Browse curated dishes, view full recipe details, and add your own creations with instant PostgreSQL
            persistence.
          </p>
        </div>

        <div className="hero__actions">
          <button className="primary-button" onClick={() => setIsModalOpen(true)}>
            Add Recipe
          </button>
        </div>
      </header>

      <section className="search-panel">
        <label htmlFor="recipe-search">Search recipes</label>
        <input
          id="recipe-search"
          type="search"
          placeholder="Search by title, ingredient, or tag"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <p>{resultLabel}</p>
      </section>

      {error && <p className="error-banner">{error}</p>}

      {!loading && recipes.length === 0 ? (
        <section className="empty-state">
          <h2>No recipes found</h2>
          <p>Try another keyword or add a new recipe.</p>
        </section>
      ) : (
        <section className="recipe-grid">
          {recipes.map((recipe) => (
            <RecipeCard key={recipe.id} recipe={recipe} />
          ))}
        </section>
      )}

      <AddRecipeForm isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} onCreated={handleCreateRecipe} />
    </section>
  );
}

export default RecipeListPage;

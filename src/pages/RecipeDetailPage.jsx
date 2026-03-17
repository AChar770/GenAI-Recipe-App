import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { fetchRecipeById } from "../lib/api";

function RecipeDetailPage() {
  const { id } = useParams();
  const [recipe, setRecipe] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const loadRecipe = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await fetchRecipeById(id);
        setRecipe(data);
      } catch (loadError) {
        setError(loadError.message);
      } finally {
        setLoading(false);
      }
    };

    loadRecipe();
  }, [id]);

  if (loading) {
    return (
      <section className="page-shell">
        <p>Loading recipe details...</p>
      </section>
    );
  }

  if (error || !recipe) {
    return (
      <section className="page-shell">
        <p className="error-banner">{error || "Recipe not found."}</p>
        <Link to="/" className="ghost-button">
          Back to Recipes
        </Link>
      </section>
    );
  }

  return (
    <section className="page-shell">
      <Link to="/" className="ghost-button">
        ← Back to Recipes
      </Link>

      <article className="detail-card">
        <img src={recipe.imageUrl} alt={recipe.title} className="detail-card__image" />

        <div className="detail-card__content">
          <p className="eyebrow">{recipe.difficulty}</p>
          <h1>{recipe.title}</h1>
          <p>{recipe.description}</p>

          <div className="detail-card__facts">
            <span>Prep: {recipe.prepMinutes} min</span>
            <span>Cook: {recipe.cookMinutes} min</span>
            <span>Serves: {recipe.servings}</span>
          </div>

          <div className="recipe-card__tags">
            {recipe.tags.map((tag) => (
              <span key={`${recipe.id}-${tag}`}>{tag}</span>
            ))}
          </div>

          <div className="detail-card__columns">
            <section>
              <h2>Ingredients</h2>
              <ul>
                {recipe.ingredients.map((ingredient) => (
                  <li key={ingredient}>{ingredient}</li>
                ))}
              </ul>
            </section>

            <section>
              <h2>Instructions</h2>
              <ol>
                {recipe.instructions.map((step) => (
                  <li key={step}>{step}</li>
                ))}
              </ol>
            </section>
          </div>
        </div>
      </article>
    </section>
  );
}

export default RecipeDetailPage;

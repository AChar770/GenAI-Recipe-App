import { Link } from "react-router-dom";

function RecipeCard({ recipe }) {
  return (
    <article className="recipe-card">
      <img src={recipe.imageUrl} alt={recipe.title} className="recipe-card__image" />
      <div className="recipe-card__body">
        <p className="recipe-card__meta">
          {recipe.difficulty} • {recipe.prepMinutes + recipe.cookMinutes} min • {recipe.servings} servings
        </p>
        <h3>{recipe.title}</h3>
        <p>{recipe.description}</p>
        <div className="recipe-card__tags">
          {recipe.tags.slice(0, 3).map((tag) => (
            <span key={`${recipe.id}-${tag}`}>{tag}</span>
          ))}
        </div>
        <Link to={`/recipes/${recipe.id}`} className="recipe-card__cta">
          View Recipe
        </Link>
      </div>
    </article>
  );
}

export default RecipeCard;

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";

const initialForm = {
  title: "",
  description: "",
  imageUrl: "",
  prepMinutes: "15",
  cookMinutes: "20",
  servings: "4",
  difficulty: "Easy",
  tags: "",
  ingredients: "",
  instructions: ""
};

function toArrayFromLines(value) {
  return value
    .split("\n")
    .map((item) => item.trim())
    .filter(Boolean);
}

function AddRecipeForm({ isOpen, onClose, onCreated }) {
  const [form, setForm] = useState(initialForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, [isOpen]);

  if (!isOpen) {
    return null;
  }

  async function handleSubmit(event) {
    event.preventDefault();
    setError("");
    setIsSubmitting(true);

    try {
      const ingredients = toArrayFromLines(form.ingredients);
      const instructions = toArrayFromLines(form.instructions);
      const title = form.title.trim();
      const description = form.description.trim();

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

      await onCreated({
        title,
        description,
        imageUrl: form.imageUrl.trim(),
        prepMinutes: Number(form.prepMinutes),
        cookMinutes: Number(form.cookMinutes),
        servings: Number(form.servings),
        difficulty: form.difficulty,
        tags: form.tags
          .split(",")
          .map((tag) => tag.trim())
          .filter(Boolean),
        ingredients,
        instructions
      });

      setForm(initialForm);
      onClose();
    } catch (submitError) {
      setError(submitError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return createPortal(
    <div className="modal-backdrop" role="presentation" onClick={onClose}>
      <aside className="recipe-form-modal" onClick={(event) => event.stopPropagation()}>
        <div className="recipe-form-modal__header">
          <h2>Add a Recipe</h2>
          <button type="button" onClick={onClose} className="ghost-button">
            Close
          </button>
        </div>

        <form className="recipe-form" onSubmit={handleSubmit}>
          <label>
            Title
            <input
              type="text"
              value={form.title}
              onChange={(event) => setForm((prev) => ({ ...prev, title: event.target.value }))}
              required
            />
          </label>

          <label>
            Description
            <textarea
              value={form.description}
              onChange={(event) => setForm((prev) => ({ ...prev, description: event.target.value }))}
              required
            />
          </label>

          <label>
            Image URL
            <input
              type="url"
              value={form.imageUrl}
              onChange={(event) => setForm((prev) => ({ ...prev, imageUrl: event.target.value }))}
              placeholder="Optional (https://...)"
            />
          </label>

          <div className="form-row">
            <label>
              Prep Minutes
              <input
                type="number"
                min="1"
                value={form.prepMinutes}
                onChange={(event) => setForm((prev) => ({ ...prev, prepMinutes: event.target.value }))}
                required
              />
            </label>

            <label>
              Cook Minutes
              <input
                type="number"
                min="0"
                value={form.cookMinutes}
                onChange={(event) => setForm((prev) => ({ ...prev, cookMinutes: event.target.value }))}
                required
              />
            </label>

            <label>
              Servings
              <input
                type="number"
                min="1"
                value={form.servings}
                onChange={(event) => setForm((prev) => ({ ...prev, servings: event.target.value }))}
                required
              />
            </label>
          </div>

          <label>
            Difficulty
            <select
              value={form.difficulty}
              onChange={(event) => setForm((prev) => ({ ...prev, difficulty: event.target.value }))}
            >
              <option>Easy</option>
              <option>Medium</option>
              <option>Hard</option>
            </select>
          </label>

          <label>
            Tags (comma separated)
            <input
              type="text"
              value={form.tags}
              onChange={(event) => setForm((prev) => ({ ...prev, tags: event.target.value }))}
              placeholder="Quick, Dinner, Family"
            />
          </label>

          <label>
            Ingredients (one per line)
            <textarea
              value={form.ingredients}
              onChange={(event) => setForm((prev) => ({ ...prev, ingredients: event.target.value }))}
              required
            />
          </label>

          <label>
            Instructions (one step per line)
            <textarea
              value={form.instructions}
              onChange={(event) => setForm((prev) => ({ ...prev, instructions: event.target.value }))}
              required
            />
          </label>

          {error && <p className="form-error">{error}</p>}

          <button type="submit" className="primary-button" disabled={isSubmitting}>
            {isSubmitting ? "Saving..." : "Save Recipe"}
          </button>
        </form>
      </aside>
    </div>,
    document.body
  );
}

export default AddRecipeForm;

const API_BASE = "/api";

async function handleResponse(response) {
  if (!response.ok) {
    let errorMessage = `Request failed (${response.status}).`;
    const contentType = response.headers.get("content-type") || "";

    if (contentType.includes("application/json")) {
      try {
        const data = await response.json();
        errorMessage = data.error || errorMessage;
      } catch {
        // ignore JSON parsing issues
      }
    } else {
      try {
        const text = (await response.text()).trim();
        if (text) {
          errorMessage = text;
        }
      } catch {
        // ignore text parsing issues
      }
    }

    throw new Error(errorMessage);
  }

  if (response.status === 204) {
    return null;
  }

  return response.json();
}

export async function fetchRecipes(search = "") {
  const query = search ? `?search=${encodeURIComponent(search)}` : "";
  const response = await fetch(`${API_BASE}/recipes${query}`);
  return handleResponse(response);
}

export async function fetchRecipeById(id) {
  const response = await fetch(`${API_BASE}/recipes/${id}`);
  return handleResponse(response);
}

export async function createRecipe(payload) {
  const response = await fetch(`${API_BASE}/recipes`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json"
    },
    body: JSON.stringify(payload)
  });

  return handleResponse(response);
}

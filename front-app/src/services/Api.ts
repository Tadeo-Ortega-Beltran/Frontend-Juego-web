let API_URL = "http://localhost:8000";

async function getData(endpoint: any) {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "GET",
    headers: {
        "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    const error = await response.json();
    console.error("DELETE Error:", error.detail);
    throw new Error(error.detail);
  }
  const data = await response.json();
  return data;
}

async function postData(endpoint: any, payload: any) {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    const error = await response.json();
    console.error("DELETE Error:", error.detail);
    throw new Error(error.detail);
  }
  const data = await response.json();
  return data;
}


async function putData(endpoint: any, payload: any) {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const error = await response.json();
    console.error("DELETE Error:", error.detail);
    throw new Error(error.detail);
  }
  
  // Verifica si la respuesta tiene contenido antes de intentar parsearla como JSON
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  return data;
}

async function deleteData(endpoint: any, payload: any) {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "DELETE",
    headers: {
      "Content-Type": "application/json",
    },
    body: payload ? JSON.stringify(payload) : null,
  });

  if (!response.ok) {
    const error = await response.json();
    console.error("DELETE Error:", error.detail);
    throw new Error(error.detail);
  }

  // Algunas APIs no devuelven contenido en DELETE:
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}

export default { getData, postData, putData, deleteData };
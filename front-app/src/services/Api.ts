let API_URL = "http://localhost:8000";

async function getData(endpoint : string) {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "GET",
    headers: {
        "Content-Type": "application/json",
    },
  });
  if (!response.ok) {
    throw new Error("Network response was not ok");
  } 
  const data = await response.json();
  return data;
}

async function postData(endpoint : string, payload : any) {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error("Network response was not ok");
  }
  const data = await response.json();
  return data;
}

async function putData(endpoint : string, payload : any) {
  const response = await fetch(`${API_URL}/${endpoint}`, {
    method: "PUT",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(payload),
  });
  if (!response.ok) {
    throw new Error("Network response was not ok");
  }
  
  // Verifica si la respuesta tiene contenido antes de intentar parsearla como JSON
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;

  return data;
}

export default { getData, postData, putData };
export async function onRequest({ request, env }) {
  if (!env.API) {
    return Response.json(
      { error: "QA API service binding missing" },
      { status: 503 }
    );
  }

  return env.API.fetch(request);
}
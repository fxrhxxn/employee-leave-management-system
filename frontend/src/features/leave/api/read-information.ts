export async function read(path: string) {
  const response = await fetch(path, { cache: "no-store", credentials: "same-origin" });
  if (response.status === 401) window.location.replace("/login/");
  if (!response.ok) throw new Error("Unable to load this information. Please retry.");
  return response.json();
}

export async function adminFetch(input, init) {
  const response = await fetch(input, init);
  if (response.status === 401 && typeof window !== "undefined") {
    window.location.replace("/admin/login");
    throw new Error("Your admin session has expired. Redirecting to sign in.");
  }
  return response;
}

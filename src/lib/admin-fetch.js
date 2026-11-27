const inFlightGets = new Map();

export async function adminFetch(input, init = {}) {
  const method = String(init.method || (typeof Request !== "undefined" && input instanceof Request ? input.method : "GET")).toUpperCase();
  let response;

  // React Strict Mode can replay mount effects in development. Share only the
  // in-flight GET; never retain private admin responses beyond the request.
  if (method === "GET" && !init.signal) {
    const key = typeof input === "string" ? input : String(input.url || input);
    let pending = inFlightGets.get(key);
    if (!pending) {
      pending = fetch(input, init).finally(() => inFlightGets.delete(key));
      inFlightGets.set(key, pending);
    }
    response = (await pending).clone();
  } else {
    response = await fetch(input, init);
  }

  if (response.status === 401 && typeof window !== "undefined") {
    window.location.replace("/admin/login");
    throw new Error("Your admin session has expired. Redirecting to sign in.");
  }
  return response;
}

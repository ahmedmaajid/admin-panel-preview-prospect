const DATABASE_NAME = "colourpress-admin";
const STORE_NAME = "drafts";
const PRODUCT_DRAFT_KEY = "product";

function openDraftDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, 1);
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) request.result.createObjectStore(STORE_NAME);
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function runDraftOperation(mode, operation) {
  const database = await openDraftDatabase();
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, mode);
      const request = operation(transaction.objectStore(STORE_NAME));
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
      transaction.onabort = () => reject(transaction.error);
    });
  } finally {
    database.close();
  }
}

export function saveProductDraft(draft) {
  return runDraftOperation("readwrite", (store) => store.put({ ...draft, savedAt: Date.now() }, PRODUCT_DRAFT_KEY));
}

export function loadProductDraft() {
  return runDraftOperation("readonly", (store) => store.get(PRODUCT_DRAFT_KEY));
}

export function deleteProductDraft() {
  return runDraftOperation("readwrite", (store) => store.delete(PRODUCT_DRAFT_KEY));
}

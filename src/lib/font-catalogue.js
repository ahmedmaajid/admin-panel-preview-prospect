import connectDB from "@/lib/mongodb";
import PersonalisationFont from "@/models/PersonalisationFont";
import { mergeFonts, normaliseFontOrder, swapFontOrder, insertFontOrder } from "@/config/fonts";

const publicFontRows = rows => normaliseFontOrder(mergeFonts(rows.map(row => ({ id: row.fontId, name: row.name, fileUrl: row.fileUrl, order: row.order, isActive: row.isActive, archived: Boolean(row.archived), ...(row.fileUrl ? { css: `"cp-${row.fontId}"` } : {}) }))));

export async function getPersonalisationFonts(activeOnly = true) {
  await connectDB();
  const rows = await PersonalisationFont.find().lean();
  const fonts = publicFontRows(rows);
  return activeOnly ? fonts.filter(font => font.isActive) : fonts;
}

// Serialize catalogue writes so simultaneous admin edits cannot leave duplicate positions.
export async function updateFontCatalogue(change) {
  await connectDB();
  const locks = PersonalisationFont.db.collection("fontorderlocks");
  await locks.updateOne({ _id: "catalogue" }, { $setOnInsert: { version: 0 } }, { upsert: true });
  const session = await PersonalisationFont.db.startSession();
  try {
    await session.withTransaction(async () => {
      await locks.updateOne({ _id: "catalogue" }, { $inc: { version: 1 } }, { session });
      const rows = await PersonalisationFont.find().session(session).lean();
      let fonts = publicFontRows(rows);
      if (change.type === "create") {
        if (fonts.some(font => font.name.toLowerCase() === change.font.name.toLowerCase())) throw Object.assign(new Error("That font name is already in use."), { status: 409 });
        await PersonalisationFont.create([change.font], { session });
        fonts = insertFontOrder(fonts, { id: change.font.fontId, ...change.font }, change.order);
      } else {
        const selected = fonts.find(font => font.id === change.id);
        if (!selected) throw Object.assign(new Error("Font not found."), { status: 404 });
        if (change.type === "delete") {
          await PersonalisationFont.updateOne({ fontId: change.id }, { $set: { archived: true, isActive: false }, $setOnInsert: { name: selected.name, fileUrl: selected.fileUrl || "", order: selected.order } }, { session, upsert: true, runValidators: true });
          fonts = fonts.filter(font => font.id !== change.id).map((font, index) => ({ ...font, order: index + 1 }));
        } else {
          fonts = swapFontOrder(fonts, change.id, change.order);
          fonts = fonts.map(font => font.id === change.id ? { ...font, isActive: change.isActive } : font);
        }
      }
      if (fonts.length) await PersonalisationFont.bulkWrite(fonts.map(font => ({ updateOne: {
        filter: { fontId: font.id },
        update: { $set: { order: font.order, isActive: font.isActive }, $setOnInsert: { name: font.name, fileUrl: font.fileUrl || "" } },
        upsert: true,
      } })), { session });
    });
  } finally { await session.endSession(); }
}

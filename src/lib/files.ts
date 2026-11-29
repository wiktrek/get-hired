export function downloadJson(fileName: string, data: unknown) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
  a.download = `${fileName.replace(/\s+/g, "_")}.json`;
  a.click();
  URL.revokeObjectURL(a.href);
}

export const readJsonFile = async (file: File): Promise<unknown> => JSON.parse(await file.text());

/** "Alex_CV.json" → "Alex CV" */
export const nameFromFile = (file: File) => file.name.replace(/\.json$/i, "").replace(/_/g, " ");

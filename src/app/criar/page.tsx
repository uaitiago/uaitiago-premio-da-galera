import Editor from "../../components/Editor";
export default async function Create({
  searchParams,
}: {
  searchParams: Promise<{ modo?: string }>;
}) {
  const mode = Number((await searchParams).modo);
  return (
    <Editor
      key={mode}
      local={
        process.env.AWARDS_LOCAL === "1" || process.env.AWARDS_PREVIEW === "1"
      }
      enabled={
        process.env.AWARDS_LOCAL === "1" ||
        !!process.env.DATABASE_URL ||
        !!process.env.AWARDS_SERVER_KEY
      }
      initial={Number.isInteger(mode) && mode >= 0 && mode <= 4 ? mode : 1}
    />
  );
}

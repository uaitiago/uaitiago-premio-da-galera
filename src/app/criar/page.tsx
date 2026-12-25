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
      initial={Number.isInteger(mode) && mode >= 0 && mode <= 4 ? mode : 1}
    />
  );
}

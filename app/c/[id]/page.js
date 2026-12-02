import ChecklistForm from "../ChecklistForm";

export default async function Page({ params }) {
  const { id } = await params;
  return <ChecklistForm id={id === "new" ? null : id} key={id} />;
}

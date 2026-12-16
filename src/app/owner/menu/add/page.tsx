import DishEditor from "./DishEditor";
export default async function AddItemPage({ searchParams }: { searchParams: Promise<{ edit?: string }> }) {
  const { edit } = await searchParams;
  return <DishEditor key={edit || "new"} editId={edit} />;
}

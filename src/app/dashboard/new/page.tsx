import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import NewJobForm from "./NewJobForm";

export default async function NewJob() {
  if (!(await isAdmin())) redirect("/login");
  return (
    <>
      <h1 style={{ fontSize: 28 }}>Create a job</h1>
      <NewJobForm />
    </>
  );
}

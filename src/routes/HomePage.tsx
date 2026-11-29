import { btnPrimary } from "../components/common/styles";
import { navigate } from "../lib/router";

/** / */
export default function HomePage() {
  return (
    <main className="grid h-full place-items-center p-6">
      <div className="flex max-w-md flex-col items-center gap-5 text-center">
        <span className="font-bold tracking-tight">Get Hired<span className="text-muted">.</span></span>
        <h1 className="text-4xl font-bold tracking-tight">Create your CV</h1>
        <p className="text-muted">Simple, free, runs only in your browser.</p>
        <button className={`${btnPrimary} px-6 py-2.5 text-[15px]`} onClick={() => navigate("/create")}>Create</button>
      </div>
    </main>
  );
}

// Shown on every page through the root layout (required by the exam rules).
export const STUDENT_NAME = "Abdullah Abid";
export const REG_NO = "FA23-BCS-006";

export default function Footer() {
  return (
    <footer className="border-t border-slate-200 bg-white">
      <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-2 px-4 py-4 text-sm text-slate-600">
        <p>
          <span className="font-semibold text-slate-800">{STUDENT_NAME}</span> · Reg. No.{" "}
          <span className="font-semibold text-slate-800">{REG_NO}</span>
        </p>
        <p>CSC337 Advanced Web Technologies · Lab Final · Variant 2 (Study rooms)</p>
      </div>
    </footer>
  );
}

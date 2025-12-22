import Link from "next/link";
import { FileQuestion, Home } from "lucide-react";

export default function NotFound() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 p-8 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-slate-50 text-slate-900 mb-6 border border-slate-200 rotate-12 hover:rotate-0 transition-transform duration-300">
          <FileQuestion className="w-10 h-10" />
        </div>
        
        <h1 className="text-2xl font-bold text-slate-900 mb-3 tracking-tight">
          Page Not Found
        </h1>
        
        <p className="text-slate-500 mb-8 leading-relaxed">
          We couldn't find the page you're looking for. It might have been removed, renamed, or doesn't exist.
        </p>

        <Link 
          href="/"
          className="inline-flex items-center justify-center gap-2 w-full bg-slate-900 text-white px-6 py-3.5 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 hover:shadow-xl hover:-translate-y-0.5 group"
        >
          <Home className="w-4 h-4" />
          <span>Go to Home</span>
        </Link>
      </div>
    </div>
  );
}

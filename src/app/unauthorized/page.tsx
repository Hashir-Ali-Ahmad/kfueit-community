import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white rounded-3xl shadow-xl shadow-slate-200/60 border border-slate-100 p-8 text-center">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-red-50 text-red-600 mb-6 border border-red-100">
          <ShieldAlert className="w-10 h-10" />
        </div>
        
        <h1 className="text-2xl font-bold text-slate-900 mb-3 tracking-tight">
          Access Restricted
        </h1>
        
        <p className="text-slate-500 mb-8 leading-relaxed">
          You do not have the necessary permissions to view this page. If you believe this is an error, please contact your administrator.
        </p>

        <Link 
          href="/"
          className="inline-flex items-center justify-center gap-2 w-full bg-slate-900 text-white px-6 py-3.5 rounded-xl font-bold hover:bg-slate-800 transition-all shadow-lg shadow-slate-900/20 hover:shadow-xl hover:-translate-y-0.5 group"
        >
          <ArrowLeft className="w-4 h-4 group-hover:-translate-x-1 transition-transform" />
          <span>Return to Home Page</span>
        </Link>
      </div>
    </div>
  );
}
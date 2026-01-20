import Link from "next/link";
import { ShieldAlert, ArrowLeft } from "lucide-react";

export default function UnauthorizedPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-card rounded-3xl shadow-xl shadow-black/5 border border-border p-8 text-center transition-all duration-300">
        <div className="inline-flex items-center justify-center w-20 h-20 rounded-2xl bg-destructive/10 text-destructive mb-6 border border-destructive/20 transition-colors">
          <ShieldAlert className="w-10 h-10" />
        </div>
        
        <h1 className="text-2xl font-bold text-foreground mb-3 tracking-tight">
          Access Restricted
        </h1>
        
        <p className="text-muted-foreground mb-8 leading-relaxed">
          You don't have the necessary permissions to view this secure administrative area. Please contact the system administrator if you believe this is an error.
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
import { useState, useEffect } from "react";
import { db, auth, handleFirestoreError } from "../lib/firebase";
import { doc, getDoc, updateDoc } from "firebase/firestore";
import { Button } from "../components/ui/button";
import { Input } from "../components/ui/input";
import { Label } from "../components/ui/label";
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from "../components/ui/card";
import { CheckCircle2, Key, Loader2, Info } from "lucide-react";

export function Settings() {
  const [apiKey, setApiKey] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    const fetchSettings = async () => {
      if (!auth.currentUser) return;
      try {
        const userDoc = await getDoc(doc(db, "users", auth.currentUser.uid));
        if (userDoc.exists()) {
          setApiKey(userDoc.data().geminiApiKey || "");
        }
      } catch (e) {
        console.error("Error fetching settings:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    if (!auth.currentUser) return;
    setSaving(true);
    setMessage({ type: "", text: "" });
    try {
      await updateDoc(doc(db, "users", auth.currentUser.uid), {
        geminiApiKey: apiKey
      }).catch(e => handleFirestoreError(e, 'update', `users/${auth.currentUser?.uid}`));
      setMessage({ type: "success", text: "API Key saved successfully!" });
    } catch (e: any) {
      console.error("Error saving API Key:", e);
      setMessage({ type: "error", text: "Failed to save API Key. Check your permissions." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64 text-slate-400">
        <Loader2 className="animate-spin mr-2" /> Loading settings...
      </div>
    );
  }

  return (
    <div className="space-y-8 animate-in fade-in-50 duration-500 pb-12">
      <div>
        <h2 className="text-4xl font-black tracking-tighter text-white mb-2 uppercase italic">Sector Config</h2>
        <p className="text-cyan-500 font-mono text-sm tracking-widest font-black uppercase flex items-center gap-2">
          <Key size={16} className="text-cyan-400" />
          Protocol: <span className="text-cyan-300">USER_LEVEL_4_ENCRYPTION</span>
        </p>
      </div>

      <div className="max-w-2xl">
        <Card className="zombie-card p-4 rounded-3xl border-2 border-cyan-900/40">
          <CardHeader>
            <CardTitle className="text-white flex items-center gap-3 text-2xl font-black tracking-tight uppercase italic">
              <Key size={24} className="text-cyan-400 drop-shadow-[0_0_8px_#00ffff]" />
              Neural Key Auth
            </CardTitle>
            <CardDescription className="text-cyan-600 font-bold uppercase tracking-widest text-[10px] mt-2">
              Inject your Google Gemini API Key to authorize neural generation cycles.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-8">
            <div className="space-y-3">
              <Label htmlFor="apiKey" className="text-white font-black uppercase tracking-widest text-xs">Access Payload (API_KEY)</Label>
              <Input 
                id="apiKey"
                type="password"
                placeholder="0x_SECURE_TOKEN_..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="bg-black/60 border-cyan-900/40 rounded-2xl py-8 focus:border-cyan-400 text-cyan-50 font-mono tracking-widest placeholder:text-cyan-900"
              />
            </div>
            
            <div className="bg-cyan-400/5 border border-cyan-400/20 rounded-3xl p-6 flex gap-4 shadow-inner">
              <Info className="text-cyan-400 shrink-0 mt-1" size={24} />
              <div className="text-[11px] text-cyan-100/60 leading-relaxed font-bold uppercase tracking-tight">
                Your neural key is strictly used for generation protocols. 
                Stored in encrypted state within your private sector.
                Acquire cycles at the <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" className="text-cyan-400 font-black hover:underline underline-offset-4 decoration-2">CYBER STUDIO GATE</a>.
              </div>
            </div>

            {message.text && (
              <div className={`p-5 rounded-2xl flex items-center gap-4 text-xs font-black uppercase tracking-widest shadow-lg animate-in zoom-in-95 duration-300 ${
                message.type === 'success' ? 'bg-cyan-500/10 text-cyan-400 border border-cyan-400/30' : 'bg-rose-500/10 text-rose-500 border border-rose-500/30'
              }`}>
                {message.type === 'success' && <CheckCircle2 size={20} className="animate-pulse" />}
                {message.text}
              </div>
            )}
          </CardContent>
          <CardFooter className="flex justify-end pt-4 pb-8 pr-8">
            <Button 
              className="h-16 px-12 bg-cyan-600 hover:bg-cyan-500 text-white font-black rounded-3xl transition-all shadow-[0_10px_40px_rgba(0,255,255,0.2)] hover:shadow-[0_15px_50px_rgba(0,255,255,0.4)] uppercase tracking-[0.3em] border-b-6 border-cyan-800 active:translate-y-1 active:border-b-2 disabled:bg-cyan-900/40"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? (
                <>
                  <Loader2 className="animate-spin mr-3" size={20} />
                  SYNCING...
                </>
              ) : "Update Protocol"}
            </Button>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}

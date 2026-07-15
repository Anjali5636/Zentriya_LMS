import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Award, ShieldCheck, ShieldAlert, Calendar, CheckCircle, ArrowLeft, Download, Printer } from 'lucide-react';

export default function PublicVerifyScreen() {
  const { code } = useParams<{ code: string }>();
  const [loading, setLoading] = useState(true);
  const [verificationResult, setVerificationResult] = useState<any>(null);

  useEffect(() => {
    const verify = async () => {
      setLoading(true);
      try {
        const res = await fetch(`/api/certificates/verify/${code}`);
        const data = await res.json();
        setVerificationResult({
          ok: res.ok,
          ...data
        });
      } catch (err) {
        console.error('Error verifying certificate:', err);
        setVerificationResult({
          ok: false,
          message: 'Network error occurred while connecting to the verification node.'
        });
      } finally {
        setLoading(false);
      }
    };

    if (code) {
      verify();
    }
  }, [code]);

  const [downloading, setDownloading] = useState(false);

  const handleDownload = async (certificateId: string) => {
    setDownloading(true);
    try {
      const response = await fetch(`/api/certificates/${certificateId}/download`);
      if (!response.ok) {
        throw new Error('Failed to download certificate');
      }
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Zentriya_Certificate_${certificateId}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error downloading certificate:', err);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between font-sans relative overflow-hidden">
      {/* Background Ornaments */}
      <div className="absolute top-0 left-0 w-full h-full opacity-[0.03] bg-[radial-gradient(#4f46e5_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none"></div>

      {/* Header */}
      <header className="h-20 border-b border-slate-800 flex items-center justify-between px-6 md:px-12 relative z-10">
        <div className="flex items-center gap-3">
          <div className="bg-brand-600 p-2.5 rounded-xl text-white">
            <Award className="h-6 w-6" />
          </div>
          <div className="flex flex-col">
            <span className="text-sm font-black tracking-widest text-white leading-none">ZENTRIYA</span>
            <span className="text-[10px] text-slate-400 font-bold tracking-widest uppercase mt-1 leading-none">IT SOLUTIONS</span>
          </div>
        </div>
        <Link 
          to="/login"
          className="text-xs text-slate-400 hover:text-white font-semibold transition-colors flex items-center gap-1 bg-slate-800 hover:bg-slate-700 px-4 py-2 rounded-xl border border-slate-700"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>LMS Portal</span>
        </Link>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col justify-center items-center px-4 py-12 relative z-10">
        {loading ? (
          <div className="text-center space-y-4">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-amber-500 mx-auto"></div>
            <p className="text-xs text-slate-400 font-medium tracking-wide">Contacting Zentriya ISO Cryptographic Registry...</p>
          </div>
        ) : (
          <div className="max-w-2xl w-full">
            {verificationResult?.valid ? (
              <div className="space-y-6">
                {/* Success Banner */}
                <div className="bg-emerald-500/10 border border-emerald-500/20 rounded-2xl p-6 text-center space-y-3">
                  <div className="h-12 w-12 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center mx-auto">
                    <ShieldCheck className="h-7 w-7" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-emerald-400 font-display">Credential Verified</h2>
                    <p className="text-xs text-slate-400 mt-1">This document is officially registered on Zentriya's live academic verification ledger.</p>
                  </div>
                </div>

                {/* Certificate Details Card */}
                <div className="bg-slate-850 border border-slate-800 rounded-3xl p-6 md:p-8 space-y-6 shadow-2xl relative">
                  <div className="absolute top-4 right-4 text-xs font-mono bg-amber-500/10 border border-amber-500/30 text-amber-500 px-2 py-0.5 rounded uppercase font-bold">
                    Active
                  </div>

                  <div className="border-b border-slate-800 pb-4">
                    <span className="text-[10px] font-mono font-bold tracking-widest text-slate-500 uppercase">GRADUATION LEDGER LOG</span>
                    <h1 className="text-xl font-bold text-white font-display mt-1">{verificationResult.certificate.courseTitle} Completion</h1>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs font-medium text-slate-400">
                    <div className="space-y-1">
                      <span className="text-slate-500 text-[10px] uppercase font-bold font-mono">Recipient Student</span>
                      <p className="text-white text-sm font-bold capitalize">{verificationResult.certificate.studentName}</p>
                      <p className="text-[10px] text-slate-500 font-mono mt-0.5">{verificationResult.certificate.studentEmail}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-slate-500 text-[10px] uppercase font-bold font-mono">Course Instructor</span>
                      <p className="text-white text-sm font-bold">{verificationResult.certificate.trainerName}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-slate-500 text-[10px] uppercase font-bold font-mono">Certificate Serial Number</span>
                      <p className="text-amber-500 font-mono font-bold">{verificationResult.certificate.certificateId}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-slate-500 text-[10px] uppercase font-bold font-mono">Verification Security Code</span>
                      <p className="text-white font-mono">{verificationResult.certificate.verificationCode}</p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-slate-500 text-[10px] uppercase font-bold font-mono">Issue Date</span>
                      <p className="text-white flex items-center gap-1">
                        <Calendar className="h-3.5 w-3.5 text-slate-500" />
                        <span>{new Date(verificationResult.certificate.issueDate || verificationResult.certificate.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}</span>
                      </p>
                    </div>

                    <div className="space-y-1">
                      <span className="text-slate-500 text-[10px] uppercase font-bold font-mono">Evaluation Grade</span>
                      <p className="text-white">
                        <span className="bg-slate-800 px-2 py-0.5 rounded font-bold border border-slate-700 text-slate-300 font-mono">{verificationResult.certificate.grade} Grade</span>
                      </p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="border-t border-slate-800 pt-6 flex flex-col sm:flex-row gap-3">
                    <button
                      onClick={() => window.print()}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-slate-800 hover:bg-slate-700 text-white border border-slate-700 rounded-xl text-xs font-bold transition-all cursor-pointer"
                    >
                      <Printer className="h-4 w-4" />
                      <span>Print Document</span>
                    </button>
                    <button
                      onClick={() => handleDownload(verificationResult.certificate.certificateId)}
                      disabled={downloading}
                      className="flex-1 flex items-center justify-center gap-2 px-4 py-2.5 bg-brand-600 hover:bg-brand-700 text-white rounded-xl text-xs font-bold transition-all cursor-pointer shadow-md disabled:opacity-50"
                    >
                      <Download className={`h-4 w-4 ${downloading ? 'animate-bounce' : ''}`} />
                      <span>{downloading ? 'Downloading...' : 'Download Digital Credential'}</span>
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-rose-500/10 border border-rose-500/20 rounded-3xl p-8 text-center space-y-4 max-w-md mx-auto">
                <div className="h-14 w-14 rounded-full bg-rose-500/20 text-rose-400 flex items-center justify-center mx-auto">
                  <ShieldAlert className="h-8 w-8" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-rose-400 font-display">
                    {verificationResult?.status === 'Revoked' ? 'Credential Revoked' : 'Verification Failed'}
                  </h2>
                  <p className="text-xs text-slate-400 mt-2 leading-relaxed">
                    {verificationResult?.message || 'The requested verification code or certificate ID is invalid or does not match any current record in our ISO database.'}
                  </p>
                </div>
                {verificationResult?.certificate && (
                  <div className="bg-slate-900/50 p-4 rounded-xl text-left text-xs text-slate-500 border border-slate-800 font-medium">
                    <span className="text-[10px] text-rose-400 uppercase font-bold block mb-1">Revoked Record Info:</span>
                    <p>Student: <strong className="text-slate-300">{verificationResult.certificate.studentName}</strong></p>
                    <p>Course: <strong className="text-slate-300">{verificationResult.certificate.courseTitle}</strong></p>
                    <p>Serial: <strong className="text-slate-300">{verificationResult.certificate.certificateId}</strong></p>
                  </div>
                )}
                <div className="pt-2">
                  <Link
                    to="/login"
                    className="inline-flex items-center gap-1 px-4 py-2 bg-slate-850 hover:bg-slate-800 text-slate-300 hover:text-white border border-slate-800 rounded-xl text-xs font-bold transition-all"
                  >
                    Return to Login
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="h-16 border-t border-slate-800 flex items-center justify-center text-[10px] text-slate-500 font-semibold tracking-wider uppercase relative z-10">
        © {new Date().getFullYear()} Zentriya IT Solutions Pvt Ltd. ISO 9001:2015 Certified.
      </footer>
    </div>
  );
}

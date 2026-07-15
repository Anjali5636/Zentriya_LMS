import React from 'react';
import { Award, X, Printer, ShieldCheck } from 'lucide-react';
import { Certificate } from '../types';
import logoImg from '../assets/images/zentriya_logo_certificate_1782641155966.jpg';

interface CertificateModalProps {
  certificate: Certificate;
  onClose: () => void;
}

const CornerBracket = ({ className }: { className: string }) => (
  <svg className={`absolute w-28 h-28 pointer-events-none ${className}`} viewBox="0 0 100 100" fill="none" xmlns="http://www.w3.org/2000/svg">
    {/* Rich deep navy/gold layered corner shield */}
    <path d="M0 0 L100 0 C70 10, 45 25, 30 45 C15 65, 5 80, 0 100 Z" fill="#0B1A30" />
    <path d="M0 0 L82 0 C58 10, 35 25, 25 40 C15 55, 5 68, 0 82 Z" fill="#047857" />
    <path d="M0 0 L68 0 C48 10, 30 22, 20 32 C10 42, 5 54, 0 68 Z" fill="#f59e0b" opacity="0.25" />
    {/* Golden trim curves */}
    <path d="M100 0 C70 10, 45 25, 30 45 C15 65, 5 80, 0 100" stroke="#d97706" strokeWidth="2.5" strokeLinecap="round" />
    <path d="M82 0 C58 10, 35 25, 25 40 C15 55, 5 68, 0 82" stroke="#f59e0b" strokeWidth="1" strokeLinecap="round" opacity="0.8" />
  </svg>
);

const ZentriyaLogo = ({ className = "w-32 h-20 mx-auto mb-1" }: { className?: string }) => (
  <img 
    src={logoImg} 
    className={`${className} mix-blend-multiply object-contain`} 
    alt="Zentriya Logo" 
    referrerPolicy="no-referrer"
  />
);

export default function CertificateModal({ certificate, onClose }: CertificateModalProps) {
  const handlePrint = () => {
    window.print();
  };

  const verifyUrl = `${window.location.origin}/verify/${certificate.verificationCode || certificate.certificateId}`;

  return (
    <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm flex justify-center items-center z-50 p-4 font-sans overflow-y-auto">
      <div className="bg-white rounded-2xl max-w-5xl w-full shadow-2xl border border-slate-100 flex flex-col overflow-hidden max-h-[95vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-2 text-indigo-700 font-bold text-sm">
            <Award className="h-5 w-5 text-indigo-600" />
            <span className="font-display">Zentriya LMS Official Academic Credential</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-1.5 text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl transition-all shadow-sm cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              <span>Print / Download PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-500 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Certificate Container */}
        <div className="p-8 md:p-12 flex-1 overflow-x-auto bg-slate-100 flex justify-center">
          <div
            id="certificate-print-area"
            style={{ WebkitPrintColorAdjust: 'exact', printColorAdjust: 'exact' } as React.CSSProperties}
            className="bg-white w-[850px] h-[600px] p-10 flex flex-col justify-between relative shadow-2xl shrink-0 select-none text-slate-800 font-sans border-8 border-slate-950 overflow-hidden"
          >
            {/* Background watermarks & borders */}
            <div className="absolute inset-0 opacity-[0.015] bg-[radial-gradient(#0f172a_1px,transparent_1px)] [background-size:12px_12px] pointer-events-none"></div>
            
            {/* Centered Huge Zentriya Logo Watermark */}
            <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.025]">
              <div className="scale-[3]">
                <ZentriyaLogo />
              </div>
            </div>

            {/* Nested Borders */}
            <div className="absolute inset-[10px] border border-amber-500/50 pointer-events-none rounded-lg"></div>
            <div className="absolute inset-[14px] border border-emerald-800/20 pointer-events-none rounded-md"></div>

            {/* Corner Decorative Ornaments */}
            <CornerBracket className="top-0 left-0" />
            <CornerBracket className="top-0 right-0 scale-x-[-1]" />
            <CornerBracket className="bottom-0 left-0 scale-y-[-1]" />
            <CornerBracket className="bottom-0 right-0 scale-x-[-1] scale-y-[-1]" />

            {/* Certificate Header */}
            <div className="text-center relative z-10 pt-4">
              <ZentriyaLogo />
              <span className="text-2xl font-cinzel tracking-[0.2em] font-extrabold text-slate-900 block leading-tight">
                ZENTRIYA
              </span>
              <p className="text-[10px] font-sans font-bold text-emerald-800 tracking-[0.25em] uppercase mt-0.5">
                IT SOLUTIONS PRIVATE LIMITED
              </p>
              
              <div className="flex items-center justify-center gap-2 my-1.5">
                <div className="w-16 h-[1px] bg-amber-500/40"></div>
                <span className="text-amber-600 text-[10px]">❖</span>
                <div className="w-16 h-[1px] bg-amber-500/40"></div>
              </div>
              
              <h2 className="text-2xl font-cinzel font-bold text-slate-900 tracking-[0.18em] uppercase block">
                Certificate
              </h2>
              <p className="text-[11px] font-cinzel font-bold text-amber-600 tracking-[0.25em] uppercase leading-none mt-1">
                OF COMPLETION
              </p>
            </div>

            {/* Recipient Details */}
            <div className="text-center relative z-10 flex-1 flex flex-col justify-center my-1">
              <p className="text-[9px] font-sans font-bold text-slate-400 tracking-[0.18em] uppercase">
                THIS CERTIFICATE IS PROUDLY PRESENTED TO
              </p>
              
              <div className="py-1">
                <h1 className="font-cursive text-5xl text-indigo-950 inline-block border-b border-amber-500/30 px-12 capitalize select-none leading-none pb-1">
                  {certificate.studentName}
                </h1>
              </div>

              <div className="flex items-center justify-center gap-2 my-1">
                <div className="w-20 h-[1px] bg-amber-500/40"></div>
                <span className="text-amber-500 text-[9px]">✿</span>
                <div className="w-20 h-[1px] bg-amber-500/40"></div>
              </div>

              <p className="text-[11px] font-serif italic text-slate-500 font-medium">
                for successfully completing the course
              </p>
              
              <h3 className="text-[19px] font-sans font-extrabold text-emerald-800 tracking-wide mt-1 leading-normal max-w-xl mx-auto">
                {certificate.courseTitle}
              </h3>
            </div>

            {/* Certificate Footer / Metadata / Signatures */}
            <div className="grid grid-cols-12 items-end gap-2 px-8 w-full mt-2 relative z-10 pb-4">
              {/* Left Column: Metadata */}
              <div className="col-span-5 text-left space-y-1.5 font-sans text-[10px]">
                {/* Completion Date */}
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
                  <div className="p-1 bg-slate-50 rounded text-slate-500">
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect>
                      <line x1="16" y1="2" x2="16" y2="6"></line>
                      <line x1="8" y1="2" x2="8" y2="6"></line>
                      <line x1="3" y1="10" x2="21" y2="10"></line>
                    </svg>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block text-[7.5px] uppercase tracking-wider leading-none">Completion Date</span>
                    <strong className="text-slate-800 font-bold text-[9.5px]">
                      {new Date(certificate.issuedAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric' })}
                    </strong>
                  </div>
                </div>

                {/* Trainer */}
                <div className="flex items-center gap-2 border-b border-slate-100 pb-1">
                  <div className="p-1 bg-slate-50 rounded text-slate-500">
                    <svg className="h-3 w-3" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                      <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path>
                      <circle cx="12" cy="7" r="4"></circle>
                    </svg>
                  </div>
                  <div>
                    <span className="text-slate-400 font-semibold block text-[7.5px] uppercase tracking-wider leading-none">Trainer</span>
                    <strong className="text-slate-800 font-bold text-[9.5px]">{certificate.trainerName || 'Rajesh Kumar'}</strong>
                  </div>
                </div>

                {/* ID & Code row */}
                <div className="grid grid-cols-2 gap-1 mt-1">
                  <div className="flex items-center gap-1">
                    <svg className="h-3 w-3 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <circle cx="12" cy="12" r="10"></circle>
                      <path d="M12 8v4l3 3"></path>
                    </svg>
                    <div>
                      <span className="text-slate-400 text-[6.5px] uppercase tracking-wider block leading-none">Certificate ID</span>
                      <span className="text-slate-700 font-mono font-bold text-[8.5px]">{certificate.certificateId}</span>
                    </div>
                  </div>
                  <div className="flex items-center gap-1">
                    <svg className="h-3 w-3 text-slate-400 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                    </svg>
                    <div>
                      <span className="text-slate-400 text-[6.5px] uppercase tracking-wider block leading-none">Verification Code</span>
                      <span className="text-slate-700 font-mono font-bold text-[8.5px]">{certificate.verificationCode || 'ZEN-ABCD-1234'}</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Center Column: Dynamic QR Code */}
              <div className="col-span-3 flex flex-col items-center justify-center">
                <div className="p-0.5 bg-white border border-amber-500/50 rounded shadow-sm">
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=110x110&data=${encodeURIComponent(verifyUrl)}`}
                    alt="Verification QR Code"
                    className="w-[64px] h-[64px]"
                    referrerPolicy="no-referrer"
                  />
                </div>
                <span className="text-[7px] font-sans font-bold uppercase tracking-widest text-slate-400 mt-1">Scan to Verify</span>
              </div>

              {/* Right Column: Signature & Official Seal */}
              <div className="col-span-4 flex flex-col items-center justify-end text-center relative">
                {/* Simulated signature with handwriting script */}
                <div className="h-8 flex items-center justify-center select-none">
                  <span className="font-cursive text-2xl text-slate-800 -rotate-2 select-none leading-none">
                    {certificate.trainerName || 'Rajesh Kumar'}
                  </span>
                </div>
                <div className="w-36 h-[1.5px] bg-slate-300"></div>
                <span className="text-[7.5px] text-slate-400 font-bold tracking-wider uppercase mt-0.5">Authorized Signature</span>
                <span className="text-[7px] text-slate-400 font-semibold tracking-wide">Zentriya IT Solutions Pvt. Ltd.</span>

                {/* Overlapping physical-style Circular Ink Seal */}
                <div className="absolute right-[-14px] bottom-[-4px] w-14 h-14 border-2 border-indigo-700/25 rounded-full flex items-center justify-center p-0.5 select-none rotate-12 pointer-events-none">
                  <div className="w-full h-full border border-dashed border-indigo-700/25 rounded-full flex flex-col items-center justify-center">
                    <span className="text-[5px] text-indigo-700/35 font-bold uppercase tracking-tighter leading-none">Zentriya</span>
                    <span className="text-[4px] text-indigo-700/35 font-semibold tracking-tighter uppercase leading-none">PVT. LTD.</span>
                    <span className="text-[4.5px] text-indigo-700/35 font-extrabold uppercase mt-0.5 border-t border-indigo-700/15 pt-0.5 px-1 leading-none">SEAL</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Verification Text */}
            <p className="text-[8px] font-sans text-center text-slate-400 font-medium tracking-normal mt-1 relative z-10">
              This certificate has been digitally generated by Zentriya LMS and can be verified using the Certificate ID or QR Code.
            </p>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500 font-medium">
          <div className="flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Document registered on Zentriya's live academic ISO 9001:2015 verification ledger.</span>
          </div>
          <button
            onClick={onClose}
            className="px-4 py-2 border border-slate-200 rounded-xl hover:bg-slate-100 text-slate-700 font-semibold transition-colors cursor-pointer"
          >
            Close Viewer
          </button>
        </div>
      </div>
    </div>
  );
}


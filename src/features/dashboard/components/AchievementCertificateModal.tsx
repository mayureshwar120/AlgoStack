import React from 'react';
import { Award, ShieldCheck, Printer, X } from 'lucide-react';
import type { AchievementCertificate } from '../../../services/learningPlannerService';

interface AchievementCertificateModalProps {
  certificate: AchievementCertificate | null;
  onClose: () => void;
}

export const AchievementCertificateModal: React.FC<AchievementCertificateModalProps> = ({
  certificate,
  onClose,
}) => {
  if (!certificate) return null;

  const formattedDate = new Date(certificate.completedAt).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });

  return (
    <div
      className="remembering-cert-modal-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      style={{ zIndex: 9999 }}
    >
      <div
        className="remembering-cert-modal-content print-cert-container"
        onClick={(e) => e.stopPropagation()}
        style={{ maxWidth: '820px', width: '100%' }}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="remembering-modal-close-btn no-print"
          title="Close Certificate"
          aria-label="Close"
        >
          <X size={18} />
        </button>

        <div
          className="remembering-certificate-frame"
          style={{
            padding: '44px 36px',
            textAlign: 'center',
            position: 'relative',
          }}
        >
          <div className="remembering-certificate-inner-border" />

          <div style={{ position: 'relative', zIndex: 10, maxWidth: '640px', margin: '0 auto' }}>
            {/* Top Branding */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '8px',
                color: 'var(--color-gold)',
                fontSize: '11px',
                fontFamily: "'JetBrains Mono', monospace",
                fontWeight: 700,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                marginBottom: '16px',
              }}
            >
              <Award size={16} />
              <span>AlgoStack Official Milestone Verification</span>
              <Award size={16} />
            </div>

            {/* Certificate Title */}
            <h2
              style={{
                fontSize: '32px',
                fontWeight: 900,
                color: 'var(--color-gold)',
                textTransform: 'uppercase',
                letterSpacing: '0.04em',
                margin: '0 0 12px 0',
                fontFamily: "'Space Grotesk', sans-serif",
                lineHeight: 1.2,
              }}
            >
              {certificate.certificateTitle || 'Certificate of Achievement'}
            </h2>

            <p
              style={{
                fontSize: '11px',
                fontFamily: "'JetBrains Mono', monospace",
                color: 'var(--color-text-secondary)',
                textTransform: 'uppercase',
                letterSpacing: '0.15em',
                margin: '0 0 16px 0',
              }}
            >
              This is proudly presented to
            </p>

            {/* Recipient Name */}
            <div
              style={{
                fontSize: '34px',
                fontWeight: 800,
                color: 'var(--color-text-primary)',
                margin: '0 0 16px 0',
                textDecoration: 'underline',
                textDecorationColor: 'color-mix(in srgb, var(--color-gold) 45%, transparent)',
                textUnderlineOffset: '8px',
                fontFamily: "'Space Grotesk', sans-serif",
              }}
            >
              {certificate.recipientName}
            </div>

            {/* Description */}
            <p
              style={{
                fontSize: '14px',
                color: 'var(--color-text-secondary)',
                lineHeight: 1.6,
                maxWidth: '560px',
                margin: '0 auto 28px',
                fontStyle: 'italic',
              }}
            >
              in recognition of completing all verified requirements for the milestone{' '}
              <strong style={{ color: 'var(--color-accent)', fontStyle: 'normal' }}>
                "{certificate.achievementTitle}"
              </strong>{' '}
              ({certificate.achievementDescription}).
            </p>

            {/* Badge & Seal Row */}
            <div
              style={{
                display: 'flex',
                flexWrap: 'wrap',
                alignItems: 'center',
                justifyContent: 'space-around',
                gap: '20px',
                paddingTop: '20px',
                borderTop: '1px solid color-mix(in srgb, var(--color-gold) 35%, transparent)',
              }}
            >
              {/* Verification Reference */}
              <div style={{ textAlign: 'left' }}>
                <div
                  style={{
                    fontSize: '10px',
                    fontFamily: "'JetBrains Mono', monospace",
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    color: 'var(--color-text-secondary)',
                    marginBottom: '2px',
                  }}
                >
                  Verification ID
                </div>
                <div
                  style={{
                    fontSize: '13px',
                    fontWeight: 700,
                    fontFamily: "'JetBrains Mono', monospace",
                    color: 'var(--color-gold)',
                  }}
                >
                  {certificate.certificateId}
                </div>
              </div>

              {/* Official Gold Seal */}
              <div
                className="remembering-gold-seal"
                style={{
                  width: '80px',
                  height: '80px',
                  borderRadius: '50%',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  justifyContent: 'center',
                  textAlign: 'center',
                  color: 'var(--color-bg)',
                  fontWeight: 900,
                  boxShadow: '0 6px 20px color-mix(in srgb, var(--color-gold) 40%, transparent), inset 0 2px 4px rgba(255, 255, 255, 0.4)',
                }}
              >
                <ShieldCheck size={22} style={{ color: 'var(--color-bg)', marginBottom: '2px' }} />
                <span
                  style={{
                    fontSize: '8px',
                    letterSpacing: '-0.02em',
                    textTransform: 'uppercase',
                    lineHeight: 1.1,
                    fontWeight: 900,
                  }}
                >
                  ALGOSTACK
                  <br />
                  VERIFIED
                </span>
              </div>

              {/* Date Issued */}
              <div style={{ textAlign: 'right' }}>
                <div
                  style={{
                    fontSize: '10px',
                    fontFamily: "'JetBrains Mono', monospace",
                    textTransform: 'uppercase',
                    letterSpacing: '0.1em',
                    color: 'var(--color-text-secondary)',
                    marginBottom: '2px',
                  }}
                >
                  Date Issued
                </div>
                <div
                  style={{
                    fontSize: '14px',
                    fontWeight: 700,
                    fontFamily: "'JetBrains Mono', monospace",
                    color: 'var(--color-text-primary)',
                  }}
                >
                  {formattedDate}
                </div>
              </div>
            </div>

            {/* Print & Action Buttons */}
            <div
              className="no-print"
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                gap: '12px',
                marginTop: '32px',
              }}
            >
              <button
                type="button"
                onClick={() => window.print()}
                className="remembering-btn-primary"
                style={{
                  padding: '10px 22px',
                  fontSize: '13px',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '8px',
                  background: 'var(--color-gold)',
                  color: 'var(--color-bg)',
                  border: 'none',
                  borderRadius: 'var(--radius-md)',
                  fontWeight: 700,
                  cursor: 'pointer',
                  transition: 'opacity 0.2s ease',
                }}
              >
                <Printer size={15} />
                <span>Print Certificate</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="remembering-btn-secondary"
                style={{
                  padding: '10px 20px',
                  fontSize: '13px',
                  background: 'transparent',
                  color: 'var(--color-text-secondary)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 'var(--radius-md)',
                  cursor: 'pointer',
                }}
              >
                <span>Close</span>
              </button>
            </div>
          </div>
        </div>
      </div>
      <style>{`
        @media print {
          body * {
            visibility: hidden;
          }
          .print-cert-container, .print-cert-container * {
            visibility: visible;
          }
          .print-cert-container {
            position: absolute;
            left: 0;
            top: 0;
            width: 100% !important;
            max-width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>
    </div>
  );
};

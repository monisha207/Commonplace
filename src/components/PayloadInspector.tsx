import { ArrowRight, ExternalLink } from 'lucide-react';
import { formatRecordCode, formatSourceLabel, type QuoteRecord } from '../types/quote.ts';

interface PayloadInspectorProps {
  quote: QuoteRecord | null;
}

export function PayloadInspector({ quote }: PayloadInspectorProps) {
  if (!quote) {
    return null;
  }

  return (
    <section
      id="inspector"
      aria-label="External API Payload Inspector"
      className="mb-10 bg-gradient-to-br from-[#EEF2FF] via-[#F5F3FF] to-[#FFF1F2] border border-[#C7D2FE] rounded-2xl p-6 md:p-8"
    >
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-5 border-b border-[#C7D2FE]">
        <div>
          <h2 className="text-base font-semibold text-[#1E1B4B]">
            API Integration &amp; Data Normalization Inspector
          </h2>
          <p className="text-xs text-[#4338CA] mt-1">
            Live upstream JSON captured from {formatSourceLabel(quote.source)} and mapped into the SQLite record ({formatRecordCode(quote.id)}).
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs font-mono tabular-nums text-[#312E81]">
          <span className="font-semibold text-[#047857]">HTTP {quote.httpStatus}</span>
          <span aria-hidden="true">·</span>
          <span className="font-semibold text-[#B45309]">{quote.latencyMs} ms</span>
          <span aria-hidden="true">·</span>
          <a
            href={quote.endpointUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1 text-[#6D28D9] hover:underline font-medium"
          >
            <span className="truncate max-w-[240px]">{quote.endpointUrl}</span>
            <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
          </a>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6">
        {/* Raw External JSON */}
        <div className="min-w-0">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-[#1E1B4B]">
              1. Raw External Response
            </h3>
            <span className="text-xs font-mono text-[#4338CA]">application/json</span>
          </div>
          <pre className="p-4 bg-[#1E1B4B] text-[#E0E7FF] border border-[#312E81] rounded-xl text-xs font-mono overflow-x-auto leading-relaxed max-h-72">
            {JSON.stringify(quote.rawPayload, null, 2)}
          </pre>
        </div>

        {/* Field Normalization Table */}
        <div className="min-w-0">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-xs font-semibold text-[#1E1B4B]">
              2. Schema Normalization to SQLite
            </h3>
            <span className="text-xs font-mono text-[#4338CA]">quotes table</span>
          </div>

          <div className="bg-white/95 border border-[#C7D2FE] rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#EEF2FF] border-b border-[#C7D2FE] text-[#312E81]">
                  <th className="py-2.5 px-3.5 font-semibold">DB Column</th>
                  <th className="py-2.5 px-3.5 font-semibold">Source Path</th>
                  <th className="py-2.5 px-3.5 font-semibold">Handling</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E0E7FF]">
                {quote.fieldMapping.map((entry) => (
                  <tr key={`${entry.targetField}-${entry.sourcePath}`}>
                    <td className="py-2.5 px-3.5 font-mono font-medium text-[#BE123C] whitespace-nowrap">
                      {entry.targetField}
                    </td>
                    <td className="py-2.5 px-3.5 font-mono text-[#0369A1] whitespace-nowrap">
                      <span className="inline-flex items-center gap-1.5">
                        <ArrowRight className="w-3 h-3 text-[#6D28D9]" aria-hidden="true" />
                        <span>{entry.sourcePath}</span>
                      </span>
                    </td>
                    <td className="py-2.5 px-3.5 text-[#3F3F46]">{entry.transform}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </section>
  );
}

import React, { useState, useRef } from 'react';
import {
  Upload,
  FileSpreadsheet,
  CheckCircle2,
  Download,
  Layers,
  FileText,
  Check,
  Loader2,
} from 'lucide-react';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../../components/ui/Card';
import { Button } from '../../components/ui/Button';
import { Badge } from '../../components/ui/Badge';
import { supabase } from '../../lib/supabase';
import { toast } from 'sonner';

export interface CsvParsedRow {
  rowIndex: number;
  fullName: string;
  officialEmail: string;
  rollNumber: string;
  instituteCode: string;
  programmeName?: string;
  currentSemester: number;
  admissionYear: number;
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface CsvImportSummary {
  total: number;
  imported: number;
  updated: number;
  matched_existing: number;
  errors: Array<{ row: number; roll_number?: string; error: string }>;
}

/**
 * Sanitizes formula injection characters (=, +, -, @, \t, \r)
 */
function sanitizeCsvValue(val: string): string {
  if (!val) return '';
  let clean = val.trim();
  if (/^[=+\-@\t\r]/.test(clean)) {
    clean = clean.replace(/^[=+\-@\t\r]+/, '');
  }
  return clean;
}

/**
 * Simple robust CSV text parser
 */
function parseCsvText(text: string): { headers: string[]; rows: string[][] } {
  const lines = text.split(/\r?\n/).filter(line => line.trim().length > 0);
  if (lines.length === 0) return { headers: [], rows: [] };

  const parseLine = (line: string): string[] => {
    const result: string[] = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
      const char = line[i];
      if (char === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (char === ',' && !inQuotes) {
        result.push(sanitizeCsvValue(cur));
        cur = '';
      } else {
        cur += char;
      }
    }
    result.push(sanitizeCsvValue(cur));
    return result;
  };

  const headers = parseLine(lines[0]);
  const rows: string[][] = [];
  for (let i = 1; i < lines.length; i++) {
    const row = parseLine(lines[i]);
    if (row.some(cell => cell.length > 0)) {
      rows.push(row);
    }
  }

  return { headers, rows };
}

export const StudentCsvRosterImporter: React.FC<{ onImportSuccess?: () => void }> = ({
  onImportSuccess,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [parsing, setParsing] = useState(false);
  const [parsedRows, setParsedRows] = useState<CsvParsedRow[]>([]);
  const [columnMap, setColumnMap] = useState<Record<string, number>>({});
  const [rawHeaders, setRawHeaders] = useState<string[]>([]);
  const [rawRows, setRawRows] = useState<string[][]>([]);
  const [showMapping, setShowMapping] = useState(false);
  const [importing, setImporting] = useState(false);
  const [importSummary, setImportSummary] = useState<CsvImportSummary | null>(null);
  const [filterView, setFilterView] = useState<'ALL' | 'VALID' | 'ERRORS'>('ALL');

  // Auto-detect column indices
  const detectColumns = (headers: string[]): Record<string, number> => {
    const map: Record<string, number> = {};
    headers.forEach((h, idx) => {
      const lower = h.toLowerCase().replace(/[^a-z0-9]/g, '');
      if (['fullname', 'name', 'studentname', 'studentfullname'].includes(lower)) map.fullName = idx;
      else if (['officialemail', 'institutionalemail', 'email', 'studentemail'].includes(lower)) map.officialEmail = idx;
      else if (['rollnumber', 'rollno', 'roll', 'enrollmentno', 'id'].includes(lower)) map.rollNumber = idx;
      else if (['institute', 'institutecode', 'school', 'faculty', 'programmecode', 'programme', 'program', 'programmcode'].includes(lower)) map.instituteCode = idx;
      else if (['currentsemester', 'semester', 'sem'].includes(lower)) map.currentSemester = idx;
      else if (['admissionyear', 'cohort', 'batch', 'year', 'graduationyear', 'expectedgraduation'].includes(lower)) map.admissionYear = idx;
    });
    return map;
  };

  const validateRows = (rows: string[][], map: Record<string, number>): CsvParsedRow[] => {
    const seenEmails = new Set<string>();
    const seenRolls = new Set<string>();

    return rows.map((row, index) => {
      const fullName = map.fullName !== undefined ? row[map.fullName] || '' : '';
      const officialEmail = map.officialEmail !== undefined ? (row[map.officialEmail] || '').toLowerCase() : '';
      const rollNumber = map.rollNumber !== undefined ? (row[map.rollNumber] || '').toUpperCase() : '';
      let instituteCode = map.instituteCode !== undefined ? (row[map.instituteCode] || '').toUpperCase() : '';

      // Normalize common display labels to canonical codes
      if (instituteCode.includes('ENGINEERING') || instituteCode.startsWith('IET')) {
        instituteCode = 'IET';
      } else if (instituteCode.includes('MANAGEMENT') || instituteCode.startsWith('IM')) {
        instituteCode = 'IM';
      } else if (instituteCode.includes('DESIGN') || instituteCode.startsWith('IOD')) {
        instituteCode = 'IOD';
      }

      const currentSemester = map.currentSemester !== undefined ? parseInt(row[map.currentSemester] || '1', 10) : 1;
      const admissionYear = map.admissionYear !== undefined ? parseInt(row[map.admissionYear] || `${new Date().getFullYear()}`, 10) : new Date().getFullYear();

      const errors: string[] = [];
      const warnings: string[] = [];

      // Required fields
      if (!fullName) errors.push('Full Name is required');
      if (!officialEmail) errors.push('Official Email is required');
      if (!rollNumber) errors.push('Roll Number is required');
      if (!instituteCode) errors.push('Institute Code is required');

      // Canonical Institute check
      if (instituteCode === 'IOT') {
        errors.push('Invalid Institute: IOT is deprecated. Must be IET (Institute of Engineering & Technology)');
      } else if (instituteCode && !['IET', 'IM', 'IOD'].includes(instituteCode)) {
        errors.push(`Invalid Institute: "${instituteCode}". Canonical options: IET, IM, IOD`);
      }

      // Email domain check
      if (officialEmail && !officialEmail.endsWith('@jklu.edu.in')) {
        errors.push('Email must belong to the @jklu.edu.in institutional domain');
      }

      // Duplicates within file
      if (officialEmail) {
        if (seenEmails.has(officialEmail)) {
          errors.push(`Duplicate institutional email in file: ${officialEmail}`);
        } else {
          seenEmails.add(officialEmail);
        }
      }

      if (rollNumber) {
        if (seenRolls.has(rollNumber)) {
          errors.push(`Duplicate roll number in file: ${rollNumber}`);
        } else {
          seenRolls.add(rollNumber);
        }
      }

      // Semester bounds
      if (isNaN(currentSemester) || currentSemester < 1 || currentSemester > 12) {
        warnings.push('Semester defaulted to 1 (must be 1-12)');
      }

      return {
        rowIndex: index + 1,
        fullName,
        officialEmail,
        rollNumber,
        instituteCode,
        currentSemester: isNaN(currentSemester) ? 1 : currentSemester,
        admissionYear: isNaN(admissionYear) ? new Date().getFullYear() : admissionYear,
        isValid: errors.length === 0,
        errors,
        warnings,
      };
    });
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    processFile(selected);
  };

  const processFile = (selectedFile: File) => {
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      toast.error('Please upload a valid CSV file (.csv)');
      return;
    }

    if (selectedFile.size > 5 * 1024 * 1024) {
      toast.error('File size exceeds the 5MB limit');
      return;
    }

    setFile(selectedFile);
    setParsing(true);
    setImportSummary(null);

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const { headers, rows } = parseCsvText(text);

        if (headers.length === 0 || rows.length === 0) {
          toast.error('CSV file contains no headers or rows');
          setParsing(false);
          return;
        }

        setRawHeaders(headers);
        setRawRows(rows);

        const map = detectColumns(headers);
        setColumnMap(map);

        const validated = validateRows(rows, map);
        setParsedRows(validated);

        // Check if critical columns detected
        if (map.officialEmail === undefined || map.rollNumber === undefined) {
          setShowMapping(true);
          toast.warning('Could not automatically map all required columns. Please review mappings.');
        } else {
          toast.success(`Parsed ${rows.length} student rows from ${selectedFile.name}`);
        }
      } catch (err: unknown) {
        toast.error('Failed to parse CSV file: ' + (err instanceof Error ? err.message : 'Unknown error'));
      } finally {
        setParsing(false);
      }
    };
    reader.readAsText(selectedFile);
  };

  const handleColumnMapChange = (field: string, colIndex: number) => {
    const updated = { ...columnMap, [field]: colIndex };
    setColumnMap(updated);
    const revalidated = validateRows(rawRows, updated);
    setParsedRows(revalidated);
  };

  const handleExecuteImport = async () => {
    const validRows = parsedRows.filter(r => r.isValid);
    if (validRows.length === 0) {
      toast.error('No valid rows to import. Please resolve the highlighted errors.');
      return;
    }

    setImporting(true);
    try {
      const payload = validRows.map(r => ({
        full_name: r.fullName,
        official_email: r.officialEmail,
        roll_number: r.rollNumber,
        institute_code: r.instituteCode,
        current_semester: r.currentSemester,
        admission_year: r.admissionYear,
      }));

      const { data, error } = await (supabase.rpc as any)('admin_import_student_roster_batch', {
        p_rows: payload,
      });

      if (error) throw error;

      const summary = data as unknown as CsvImportSummary;
      setImportSummary(summary);
      toast.success(
        `Imported ${summary.imported} new records, updated ${summary.updated}, and auto-verified ${summary.matched_existing} registered accounts!`
      );

      if (onImportSuccess) onImportSuccess();
    } catch (err: unknown) {
      toast.error('Roster import failed: ' + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setImporting(false);
    }
  };

  const downloadSampleTemplate = () => {
    const csvContent =
      'Full Name,Institutional Email,Roll Number,Institute,Current Semester,Admission Year\n' +
      'Aarav Sharma,aarav.sharma@jklu.edu.in,2022BTECH001,IET,6,2022\n' +
      'Chirag Kumar,chiragkumar2025@jklu.edu.in,2022BTECH088,IET,6,2022\n' +
      'Priya Joshi,priya.joshi@jklu.edu.in,2022BTECH019,IET,4,2022\n' +
      'Raghav Saxena,raghav.saxena@jklu.edu.in,2022BBA022,IM,6,2022\n' +
      'Riya Verma,riya.verma@jklu.edu.in,2022BDES015,IOD,6,2022\n';

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', 'jklu_student_roster_template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const validCount = parsedRows.filter(r => r.isValid).length;
  const errorCount = parsedRows.length - validCount;

  const filteredDisplayRows = parsedRows.filter(r => {
    if (filterView === 'VALID') return r.isValid;
    if (filterView === 'ERRORS') return !r.isValid;
    return true;
  });

  return (
    <div className="space-y-6">
      {/* Importer Introduction Card */}
      <Card variant="default" className="shadow-sm border-zinc-200/80 bg-white">
        <CardHeader className="pb-3 border-b border-zinc-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <CardTitle className="text-base font-heading font-semibold text-zinc-900 flex items-center gap-2">
              <FileSpreadsheet className="w-5 h-5 text-[#994073]" strokeWidth={1.75} />
              Pre-Enrolled Student CSV Roster Importer
            </CardTitle>
            <CardDescription className="text-xs text-zinc-500 font-sans mt-0.5">
              Bulk-register official registrar records, validate canonical institutes (IET, IM, IOD), and auto-verify registered student accounts.
            </CardDescription>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={downloadSampleTemplate}
            className="text-xs text-zinc-700 hover:text-zinc-900"
          >
            <Download className="w-3.5 h-3.5 mr-1.5 text-zinc-500" />
            Download Sample CSV
          </Button>
        </CardHeader>
        <CardContent className="p-6 space-y-6 font-sans">
          {/* Upload Area */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-2 border-dashed rounded-xl p-8 text-center cursor-pointer transition-colors ${
              file
                ? 'border-emerald-300 bg-emerald-50/30'
                : 'border-zinc-300 hover:border-[#994073] hover:bg-zinc-50/50'
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv"
              onChange={handleFileChange}
              className="hidden"
            />
            <div className="w-12 h-12 rounded-full bg-zinc-100 text-[#994073] mx-auto flex items-center justify-center mb-3">
              {parsing ? (
                <Loader2 className="w-6 h-6 animate-spin text-[#994073]" />
              ) : (
                <Upload className="w-6 h-6" strokeWidth={1.75} />
              )}
            </div>
            <div className="text-sm font-semibold text-zinc-900">
              {file ? file.name : 'Click to select or drag and drop official university roster CSV'}
            </div>
            <p className="text-xs text-zinc-500 mt-1">
              Supports .csv files up to 5MB • Formula injection protection enabled • Canonical institutes: IET, IM, IOD
            </p>
          </div>

          {/* Column Mapping Section */}
          {rawHeaders.length > 0 && (
            <div className="p-4 rounded-xl border border-zinc-200 bg-zinc-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-xs font-semibold text-zinc-800 flex items-center gap-1.5">
                  <Layers className="w-4 h-4 text-[#994073]" />
                  Column Header Mappings ({rawHeaders.length} headers detected)
                </div>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowMapping(!showMapping)}
                  className="text-xs h-7"
                >
                  {showMapping ? 'Hide Mappings' : 'Review / Edit Mappings'}
                </Button>
              </div>

              {showMapping && (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 pt-2 text-xs">
                  {[
                    { field: 'fullName', label: 'Full Name *' },
                    { field: 'officialEmail', label: 'Institutional Email *' },
                    { field: 'rollNumber', label: 'Roll Number *' },
                    { field: 'instituteCode', label: 'Institute Code (IET/IM/IOD) *' },
                    { field: 'currentSemester', label: 'Current Semester' },
                    { field: 'admissionYear', label: 'Admission Year' },
                  ].map(({ field, label }) => (
                    <div key={field} className="space-y-1">
                      <label className="text-[11px] font-semibold text-zinc-600">{label}</label>
                      <select
                        value={columnMap[field] !== undefined ? columnMap[field] : ''}
                        onChange={(e) => handleColumnMapChange(field, parseInt(e.target.value, 10))}
                        className="w-full text-xs p-1.5 bg-white border border-zinc-300 rounded-md focus:ring-1 focus:ring-[#994073]"
                      >
                        <option value="">-- Select Column --</option>
                        {rawHeaders.map((h, i) => (
                          <option key={i} value={i}>
                            Column {i + 1}: {h}
                          </option>
                        ))}
                      </select>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Validation Summary Metrics */}
          {parsedRows.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3 bg-zinc-50 border border-zinc-200 rounded-lg">
                <span className="text-[11px] text-zinc-500 font-medium">Total Rows</span>
                <p className="text-xl font-bold font-mono text-zinc-900 mt-0.5">{parsedRows.length}</p>
              </div>

              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg">
                <span className="text-[11px] text-emerald-700 font-medium">Valid for Import</span>
                <p className="text-xl font-bold font-mono text-emerald-800 mt-0.5">{validCount}</p>
              </div>

              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg">
                <span className="text-[11px] text-rose-700 font-medium">Errors / Blocked</span>
                <p className="text-xl font-bold font-mono text-rose-800 mt-0.5">{errorCount}</p>
              </div>

              <div className="p-3 bg-purple-50 border border-purple-200 rounded-lg flex flex-col justify-center">
                <Button
                  variant="primary"
                  size="sm"
                  disabled={importing || validCount === 0}
                  isLoading={importing}
                  onClick={handleExecuteImport}
                  className="w-full text-xs bg-[#994073] hover:bg-[#803360] shadow-sm"
                >
                  Confirm & Import ({validCount})
                </Button>
              </div>
            </div>
          )}

          {/* Post-Import Execution Result Card */}
          {importSummary && (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2 animate-in fade-in">
              <div className="flex items-center gap-2 text-emerald-900 font-semibold text-sm">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 flex-shrink-0" />
                Roster Import Successfully Committed
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs text-emerald-800 font-mono pt-1">
                <div>Total Processed: <strong>{importSummary.total}</strong></div>
                <div>New Records: <strong>{importSummary.imported}</strong></div>
                <div>Updated Records: <strong>{importSummary.updated}</strong></div>
                <div>Auto-Verified Users: <strong>{importSummary.matched_existing}</strong></div>
              </div>
              {importSummary.errors && importSummary.errors.length > 0 && (
                <div className="pt-2 text-xs text-rose-700">
                  <span className="font-semibold">{importSummary.errors.length} skipped row(s):</span>
                  <ul className="list-disc pl-5 mt-1 space-y-0.5">
                    {importSummary.errors.map((err, i) => (
                      <li key={i}>
                        Row {err.row} ({err.roll_number || 'N/A'}): {err.error}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {/* Preview Table with Filter Tabs */}
          {parsedRows.length > 0 && (
            <div className="space-y-3">
              <div className="flex items-center justify-between border-b border-zinc-200 pb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-zinc-800">
                  <FileText className="w-4 h-4 text-zinc-500" />
                  Structured CSV Preview ({parsedRows.length} rows)
                </div>
                <div className="flex items-center gap-1.5 text-xs">
                  <button
                    onClick={() => setFilterView('ALL')}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      filterView === 'ALL'
                        ? 'bg-zinc-900 text-white'
                        : 'bg-zinc-100 text-zinc-600 hover:bg-zinc-200'
                    }`}
                  >
                    All ({parsedRows.length})
                  </button>
                  <button
                    onClick={() => setFilterView('VALID')}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      filterView === 'VALID'
                        ? 'bg-emerald-700 text-white'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    Valid ({validCount})
                  </button>
                  <button
                    onClick={() => setFilterView('ERRORS')}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      filterView === 'ERRORS'
                        ? 'bg-rose-700 text-white'
                        : 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                    }`}
                  >
                    Errors ({errorCount})
                  </button>
                </div>
              </div>

              <div className="border border-zinc-200 rounded-xl overflow-hidden shadow-sm">
                <div className="max-h-80 overflow-y-auto">
                  <table className="w-full text-left text-xs font-sans">
                    <thead className="bg-zinc-50 border-b border-zinc-200 text-zinc-500 uppercase font-mono text-[10px] sticky top-0">
                      <tr>
                        <th className="p-2.5">Row</th>
                        <th className="p-2.5">Status</th>
                        <th className="p-2.5">Roll Number</th>
                        <th className="p-2.5">Full Name</th>
                        <th className="p-2.5">Institutional Email</th>
                        <th className="p-2.5">Institute</th>
                        <th className="p-2.5">Sem</th>
                        <th className="p-2.5">Validation Notes</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-100 bg-white">
                      {filteredDisplayRows.map((r) => (
                        <tr
                          key={r.rowIndex}
                          className={r.isValid ? 'hover:bg-zinc-50/50' : 'bg-rose-50/30'}
                        >
                          <td className="p-2.5 font-mono text-zinc-400">#{r.rowIndex}</td>
                          <td className="p-2.5">
                            {r.isValid ? (
                              <Badge variant="success" size="sm" className="text-[10px]">
                                Ready
                              </Badge>
                            ) : (
                              <Badge variant="destructive" size="sm" className="text-[10px]">
                                Error
                              </Badge>
                            )}
                          </td>
                          <td className="p-2.5 font-mono font-semibold text-zinc-900">
                            {r.rollNumber || '—'}
                          </td>
                          <td className="p-2.5 text-zinc-800">{r.fullName || '—'}</td>
                          <td className="p-2.5 font-mono text-zinc-600">{r.officialEmail || '—'}</td>
                          <td className="p-2.5 font-semibold text-zinc-900">
                            {r.instituteCode || '—'}
                          </td>
                          <td className="p-2.5 font-mono text-zinc-600">{r.currentSemester}</td>
                          <td className="p-2.5 text-[11px]">
                            {r.errors.length > 0 ? (
                              <span className="text-rose-600 font-medium">{r.errors.join(' • ')}</span>
                            ) : r.warnings.length > 0 ? (
                              <span className="text-amber-600">{r.warnings.join(' • ')}</span>
                            ) : (
                              <span className="text-emerald-600 flex items-center gap-1">
                                <Check className="w-3.5 h-3.5 text-emerald-600" /> Canonical & Valid
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
};

'use client'
import { useState, useCallback, useEffect } from 'react'

export const LANGS = { en: 'English', lg: 'Oluganda' } as const
export type Lang = keyof typeof LANGS

const STORAGE_KEY = 'dukaguard:settings'

const en: Record<string, string> = {
  subtitle: 'Agricultural Input Authentication',
  overview: 'Overview', overview_desc: 'Platform statistics and activity',
  brand: 'Brand', brand_desc: 'Brand dashboard and heatmaps',
  regulator: 'Regulator', regulator_desc: 'Risk queue and inspection tools',
  dealer: 'Dealer', dealer_desc: 'Dealer trust portal',
  products: 'Products', products_desc: 'Browse product catalog and stats',
  reports: 'Reports', reports_desc: 'Counterfeit reports management',
  lookup: 'Lookup', lookup_desc: 'Batch code verification lookup',
  verify: 'Verify', verify_desc: 'Scan and verify products',
  models: 'Models', models_desc: 'CV model version management',
  total_verifications: 'Total Verifications', active_dealers: 'Active Dealers',
  open_reports: 'Open Reports', confirmed_counterfeits: 'Confirmed Counterfeits',
  avg_trust_score: 'Avg Trust Score', search_placeholder: 'Search...',
  no_data: 'No data available', loading: 'Loading...', error: 'An error occurred',
  submit: 'Submit', cancel: 'Cancel', save: 'Save', close: 'Close',
  settings: 'Settings', verification_pass: 'Verification Passed',
  verification_fail: 'Verification Failed', report_submitted: 'Report Submitted',
  scan_product: 'Scan Product', good_morning: 'Good morning',
  good_afternoon: 'Good afternoon', good_evening: 'Good evening',
  protecting_farmers: "Protecting Uganda's Farmers from Counterfeit Inputs",
  district: 'District', status: 'Status', date: 'Date', result: 'Result',
  method: 'Method', product: 'Product', batch_code: 'Batch Code',
  cv_score: 'CV Score', failure_type: 'Failure Type', description: 'Description',
  all: 'All', open: 'Open', confirmed: 'Confirmed', dismissed: 'Dismissed',
  under_review: 'Under Review', pending: 'Pending', pass: 'Pass', fail: 'Fail',
  high_risk: 'High Risk', medium_risk: 'Medium Risk', low_risk: 'Low Risk',
  dealers: 'Dealers', products_monitored: 'Products Monitored',
  batches_tracked: 'Batches Tracked', active_alerts: 'Active Alerts',
  avg_pass_rate: 'Avg Pass Rate', recent_activity: 'Recent Activity',
  recent_verifications: 'Recent Verifications', recent_reports: 'Recent Reports',
  district_risk_overview: 'District Risk Overview', no_results: 'No results found',
  try_different_search: 'Try a different search term',
  enter_batch_code: 'Enter batch code...', recent_searches: 'Recent Searches',
  clear_history: 'Clear History', scan_again: 'Scan Another',
  report_issue: 'Report Issue', new_report: 'New Report',
  dealer_name: 'Dealer Name', district_required: 'District',
  failure_type_required: 'Failure Type', crop_failure: 'Crop failure',
  ineffective_pesticide: 'Ineffective pesticide', no_germination: 'No germination',
  packaging_mismatch: 'Packaging mismatch', other: 'Other',
  description_placeholder: 'Describe the issue...', submit_report: 'Submit Report',
  under_review_msg: 'Your report is under review', submit_another: 'Submit Another',
  compare_dealers: 'Compare Dealers', select_dealer: 'Select dealer',
  trust_score: 'Trust Score', verification_count: 'Verifications',
  report_count: 'Reports', pass_rate: 'Pass Rate',
  report_density: 'Report Density', self_checks: 'Self-Checks', recency: 'Recency',
  brand_dashboard: 'Brand Dashboard', district_heatmap: 'District Heatmap',
  batch_fraud_alerts: 'Batch Fraud Alerts',
  market_intelligence: 'Market Intelligence', verified: 'Verified',
  not_verified: 'Not Verified', not_found: 'Not Found', recalled: 'Recalled',
  session_started: 'Session Started', session_ended: 'Session Ended',
  ussd_simulator: 'USSD Simulator', ussd_desc: 'Test USSD verification flow',
  start_session: 'Start Session', new_session: 'New Session', send: 'Send',
  phone_placeholder: '+256...', enter_code: 'Enter code...',
  no_alerts: 'No active alerts', no_data_available: 'No data available',
  good: 'Good', needs_attention: 'Needs attention', critical: 'Critical',
  no_critical_alerts: 'No critical alerts', select_brand: 'Select brand',
  all_brands: 'All Brands (Overview)', logout: 'Logout', login: 'Login',
  phone_number: 'Phone Number', enter_phone: 'Enter your phone number',
  otp_code: 'OTP Code', enter_otp: 'Enter OTP code', verify_otp: 'Verify OTP',
  resend: 'Resend', resend_in: 'Resend in', seconds: 'seconds',
  login_success: 'Login Successful', settings_title: 'Settings', theme: 'Theme',
  light_mode: 'Light Mode', dark_mode: 'Dark Mode', system_mode: 'System',
  compact_mode: 'Compact Mode', auto_refresh: 'Auto Refresh', about: 'About',
  about_text: 'DukaGuard is an agricultural input authentication platform protecting Ugandan farmers from counterfeit products.',
  version: 'Version', role: 'Role', location: 'Location',
  export_csv: 'Export CSV', export_json: 'Export JSON', filter: 'Filter',
  category: 'Category', fertilizer: 'Fertilizer', seed: 'Seed',
  pesticide: 'Pesticide', herbicide: 'Herbicide', all_categories: 'All Categories',
}

const lg: Record<string, string> = {
  subtitle: "Okugenzesa Ebyambulizibwa by'Obulimi",
  overview: 'Okulaba', overview_desc: "Embalirira n'okutambula kw'ekitongole",
  brand: 'Akamaka', brand_desc: 'Ekifananyi kya kamaka',
  regulator: 'Omulamuzi', regulator_desc: "Olukalala olw'obulabe n'okukebera",
  dealer: 'Omuddukanya', dealer_desc: "Ekifo ky'omuddukanya",
  products: 'Ebyambulizibwa', products_desc: 'Okulaba ebyambulizibwa',
  reports: 'Ebirowoozo', reports_desc: 'Okukola ku birowoozo',
  lookup: 'Noonya', lookup_desc: "Okunoonya namba y'ekipimo",
  verify: 'Kebera', verify_desc: "Sikana n'okebere ebyambulizibwa",
  models: 'Amakolero', models_desc: "Enkola y'amakolero ga CV",
  total_verifications: 'Obukebera Obwonna', active_dealers: 'Abaddukanya Abakola',
  open_reports: 'Ebirowoozo Ebikyuka', confirmed_counterfeits: 'Ebikozesebwa Ebya Kabi',
  avg_trust_score: 'Obwire', search_placeholder: 'Noonya...',
  no_data: 'Tewali data', loading: 'Kitegekeese...', error: 'Waliwo ensobi',
  submit: 'Werezza', cancel: 'Sazaamu', save: 'Tereka', close: 'Gala',
  settings: 'Entegeka', verification_pass: 'Okukebera Kuddirira',
  verification_fail: 'Okukebera TeKuddirira', report_submitted: 'Ekirowoozo Kirezeddwa',
  scan_product: 'Sikana Ekintu', good_morning: 'Osiibye otya',
  good_afternoon: 'Osiibye otya', good_evening: 'Oli Mulembe',
  protecting_farmers: "Okukuuma Abalimi ba Uganda Ku Bintu Ebya Kabi",
  district: 'Akabondo', status: 'Obulamu', date: 'Ebisinzin', result: 'Ebivaamu',
  method: 'Enkola', product: 'Ekintu', batch_code: "Namba y'ekipimo",
  cv_score: 'Amaka ga CV', failure_type: 'Ensobi', description: 'Okugamba',
  all: 'Byonna', open: 'Bikyukakyuka', confirmed: 'Kakasiddwako',
  dismissed: 'Kijjawo', under_review: 'Kikekezesebwa', pending: 'Teliwulire',
  pass: 'Kuddirira', fail: 'Tekyakola', high_risk: 'Obulabe Obunji',
  medium_risk: 'Obulabe Obugwanvu', low_risk: 'Obulabe Obutono',
  dealers: 'Abaddukanya', products_monitored: 'Ebyambulizibwa Ekeberesebwa',
  batches_tracked: 'E bipimo Ebyakubiri', active_alerts: 'Okulabula Okukola',
  avg_pass_rate: 'Obwire Obugemu', recent_activity: 'Emirimu Egikadde',
  recent_verifications: 'Obukebera Obukadde', recent_reports: 'Ebirowoozo Ebikadde',
  district_risk_overview: 'Okulaba Obulabe mu Disitikuliti',
  no_results: 'Tewali ebivaamu',
  try_different_search: 'Gezaako olunyiriri olulala',
  enter_batch_code: "Yingiza namba y'ekipimo...",
  recent_searches: 'Okunoonya Okukadde', clear_history: 'Sazaamu Ebikadde',
  scan_again: 'Sikana Ddala', report_issue: 'Tteka Ekisa',
  new_report: 'Ekirowoozo Ekipya',
  dealer_name: "Erinnya ly'omuddukanya", district_required: 'Disitikuliti',
  failure_type_required: 'Ensobi', crop_failure: 'Ebimera Tebyitawo',
  ineffective_pesticide: 'Obubembe Tebukola', no_germination: 'Tebulina Kukura',
  packaging_mismatch: 'Obufunza Tebwenkanankana', other: 'Ebirala',
  description_placeholder: 'Sala ensobi...', submit_report: 'Werezza Ekirowoozo',
  under_review_msg: 'Ekirowoozo kikekezesebwa', submit_another: 'Werezza Ekirala',
  compare_dealers: 'Lengeranya Abaddukanya', select_dealer: 'Londako omuddukanya',
  trust_score: 'Obwire', verification_count: 'Obukebera',
  report_count: 'Ebirowoozo', pass_rate: 'Obwire Obukuddirira',
  report_density: "Obugazi bw'ebirowoozo", self_checks: "Enkebera Ez'obudde",
  recency: 'Obukadde', brand_dashboard: 'Ekifananyi kya Kamaka',
  district_heatmap: 'Akasa Obulabe', batch_fraud_alerts: 'Okulabula Ebya Kabi',
  market_intelligence: 'Amakuru Aga Makati', verified: 'Kakasiddwako',
  not_verified: 'Takakasiddwako', not_found: 'Tetulabise', recalled: 'Ekyakyusidwako',
  session_started: 'Essaawa Etandisiddwako', session_ended: 'Essaawa Egeddwa',
  ussd_simulator: 'USSD Kagezesa',
  ussd_desc: 'Kagezesa enkyukakyuka ya USSD',
  start_session: 'Tandika Essaawa', new_session: 'Essaawa Ekipya', send: 'Wekesa',
  phone_placeholder: '+256...', enter_code: 'Yingiza koodi...',
  no_alerts: 'Tewali okulabula', no_data_available: 'Tewali data eriwo',
  good: 'Kirungi', needs_attention: 'Kyetaagisa okulabika',
  critical: 'Obulabe Obunji', no_critical_alerts: 'Tewali obulabe obunji',
  select_brand: 'Londako kamaka', all_brands: 'Amakama Agonna',
  logout: 'Fulumya', login: 'Yingira', phone_number: 'Namba ya Simu',
  enter_phone: 'Yingiza namba ya simu', otp_code: 'Koodi ya OTP',
  enter_otp: 'Yingiza koodi ya OTP', verify_otp: 'Kebera OTP',
  resend: 'Werezza Ddala', resend_in: 'Werezza mu', seconds: 'amasengendazi',
  login_success: 'Okuyingira Kuddirira', settings_title: 'Entegeka', theme: 'Endabika',
  light_mode: 'Endabika Ennungi', dark_mode: 'Endabika Emyini',
  system_mode: 'Sisitemu', compact_mode: 'Endabika Entono',
  auto_refresh: 'Kyenkanyi Yawansi', about: 'Ebiwerewo',
  about_text: 'DukaGuard kye kifo ekukuuma abalimi ba Uganda ku bintu ebya kabi.',
  version: 'Kamu', role: 'Omukolo', location: 'Ekifo',
  export_csv: 'Teka CSV', export_json: 'Teka JSON', filter: 'Londa',
  category: 'Ekika', fertilizer: 'Ebirime', seed: 'Obulimi',
  pesticide: 'Obubembe', herbicide: 'Obutabula', all_categories: 'Amaka Aganna',
}
const dicts: Record<Lang, Record<string, string>> = { en, lg }

export function t(key: string, lang: Lang = 'en'): string {
  return dicts[lang][key] ?? dicts.en[key] ?? key
}

function loadLang(): Lang {
  if (typeof window === 'undefined') return 'en'
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const s = raw ? JSON.parse(raw) : null
    if (s && s.language && (s.language === 'en' || s.language === 'lg')) return s.language as Lang
  } catch { /* ignore */ }
  return 'en'
}

function persistLang(lang: Lang) {
  if (typeof window === 'undefined') return
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    const s = raw ? JSON.parse(raw) : {}
    s.language = lang
    localStorage.setItem(STORAGE_KEY, JSON.stringify(s))
  } catch { /* ignore */ }
}

export function useTranslation() {
  const [lang, setLangState] = useState<Lang>(loadLang)

  useEffect(() => {
    const handler = () => setLangState(loadLang())
    window.addEventListener('dukaguard:settings-changed', handler)
    return () => window.removeEventListener('dukaguard:settings-changed', handler)
  }, [])

  const setLang = useCallback((l: Lang) => {
    setLangState(l)
    persistLang(l)
    window.dispatchEvent(new CustomEvent('dukaguard:settings-changed'))
  }, [])

  const bound = useCallback((key: string) => t(key, lang), [lang])

  return { t: bound, lang, setLang }
}

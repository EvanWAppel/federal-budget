// Footnoted sources, ported verbatim from the legacy page. Order sets footnote numbers.

export interface Source {
  key: string;
  publisher: string;
  title: string;
  url: string;
}

export const sources: readonly Source[] = [
  {
    key: "mts",
    publisher: "U.S. Treasury",
    title: "Monthly Treasury Statement, September 2026",
    url: "https://fiscaldata.treasury.gov/static-data/published-reports/mts/MonthlyTreasuryStatement_202609.pdf",
  },
  {
    key: "glo",
    publisher: "Government Accountability Office",
    title: "A Glossary of Terms Used in the Federal Budget Process",
    url: "https://www.govinfo.gov/content/pkg/GAOREPORTS-GAO-05-734SP/html/GAOREPORTS-GAO-05-734SP.htm",
  },
  {
    key: "rev",
    publisher: "Congressional Budget Office",
    title: "Monthly Budget Review: Summary for Fiscal Year 2026",
    url: "https://www.cbo.gov/publication/61986",
  },
  {
    key: "bea",
    publisher: "Bureau of Economic Analysis",
    title: "Glossary: Gross domestic product",
    url: "https://bea.gov/help/glossary/gross-domestic-product-gdp",
  },
  {
    key: "fun",
    publisher: "House Budget Committee Democrats",
    title: "Budget Functions",
    url: "https://democrats-budget.house.gov/budgets/budget-functions",
  },
  {
    key: "crs",
    publisher: "Congressional Research Service",
    title: "Functional Categories of the Federal Budget",
    url: "https://www.everycrsreport.com/reports/98-280.html",
  },
  {
    key: "ssa",
    publisher: "Social Security Administration",
    title: "Monthly Statistical Snapshot, November 2026",
    url: "https://www.ssa.gov/policy/docs/quickfacts/stat_snapshot/",
  },
  {
    key: "hhs",
    publisher: "Department of Health and Human Services",
    title: "What is the difference between Medicare and Medicaid?",
    url: "https://www.hhs.gov/answers/medicare-and-medicaid/what-is-the-difference-between-medicare-medicaid",
  },
  {
    key: "kff",
    publisher: "KFF",
    title: "Medicare Advantage in 2026: Enrollment Update and Key Trends",
    url: "https://www.kff.org/medicare/medicare-advantage-in-2026-enrollment-update-and-key-trends/",
  },
  {
    key: "cms",
    publisher: "Medicaid.gov",
    title: "Medicaid and CHIP Enrollment Snapshot, August 2026",
    url: "https://www.medicaid.gov/resources-for-states/downloads/eligib-oper-and-enrol-snap-aug2026.pdf",
  },
  {
    key: "opt",
    publisher: "Congressional Budget Office",
    title: "Options for Reducing the Deficit: 2027 to 2036",
    url: "https://www.cbo.gov/publication/62259",
  },
  {
    key: "irs",
    publisher: "Internal Revenue Service",
    title: "Tax inflation adjustments for tax year 2026",
    url: "https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill",
  },
  {
    key: "otf",
    publisher: "Congressional Budget Office",
    title: "Updated Budgetary Projections of Tariffs as of July 31, 2026",
    url: "https://www.cbo.gov/publication/62704",
  },
  {
    key: "oit",
    publisher: "Congressional Budget Office",
    title: "Option: Increase Individual Income Tax Rates on Ordinary Income",
    url: "https://www.cbo.gov/budget-options/62984",
  },
  {
    key: "tpp",
    publisher: "Tax Policy Center",
    title: "What are the major federal payroll taxes, and how much money do they raise?",
    url: "https://www.taxpolicycenter.org/briefing-book/what-are-major-federal-payroll-taxes-and-how-much-money-do-they-raise",
  },
  {
    key: "cbb",
    publisher: "Social Security Administration",
    title: "Contribution and Benefit Base",
    url: "https://www.ssa.gov/OACT/COLA/cbb.html",
  },
  {
    key: "oca",
    publisher: "Congressional Budget Office",
    title: "Option: Subject All Earnings to the Social Security Payroll Tax",
    url: "https://www.cbo.gov/budget-options/62996",
  },
  {
    key: "tpc",
    publisher: "Tax Policy Center",
    title: "How does the corporate income tax work?",
    url: "https://taxpolicycenter.org/briefing-book/how-does-corporate-income-tax-work",
  },
  {
    key: "oco",
    publisher: "Congressional Budget Office",
    title: "Option: Increase the Corporate Income Tax Rate",
    url: "https://www.cbo.gov/budget-options/62998",
  },
  {
    key: "tpv",
    publisher: "Tax Policy Center",
    title: "What is a VAT?",
    url: "https://taxpolicycenter.org/briefing-book/what-vat",
  },
  {
    key: "tpi",
    publisher: "Tax Policy Center",
    title: "How would a VAT be collected?",
    url: "https://taxpolicycenter.org/briefing-book/how-would-vat-be-collected",
  },
  {
    key: "ovt",
    publisher: "Congressional Budget Office",
    title: "Option: Impose a Value-Added Tax",
    url: "https://www.cbo.gov/budget-options/63007",
  },
  {
    key: "tpb",
    publisher: "Tax Policy Center",
    title: "What is a carbon tax?",
    url: "https://www.taxpolicycenter.org/briefing-book/what-carbon-tax",
  },
  {
    key: "ocb",
    publisher: "Congressional Budget Office",
    title: "Option: Impose a Tax on Emissions of Greenhouse Gases",
    url: "https://www.cbo.gov/budget-options/63008",
  },
  {
    key: "crt",
    publisher: "Congressional Research Service",
    title: "U.S. Tariff Policy: Overview",
    url: "https://www.everycrsreport.com/reports/IF11030.html",
  },
  {
    key: "usf",
    publisher: "USAFacts",
    title: "What are tariffs and how do they work?",
    url: "https://usafacts.org/articles/what-are-tariffs-and-how-do-they-work/",
  },
  {
    key: "nip",
    publisher: "Congressional Budget Office",
    title: "Net interest primer, December 2020",
    url: "https://www.cbo.gov/system/files/2020-12/56780-Net-Interest-Primer.pdf",
  },
  {
    key: "gao",
    publisher: "Government Accountability Office",
    title: "Audit of the federal debt schedules, fiscal 2026",
    url: "https://www.gao.gov/products/gao-27-108795",
  },
  {
    key: "outl",
    publisher: "Congressional Budget Office",
    title: "The Budget and Economic Outlook: 2026 to 2036",
    url: "https://www.cbo.gov/publication/62105",
  },
  {
    key: "b20",
    publisher: "Congressional Budget Office",
    title: "An Update to the Budget Outlook: 2020 to 2030",
    url: "https://www.cbo.gov/publication/56542",
  },
  {
    key: "ofr",
    publisher: "Congressional Budget Office",
    title: "Option: Raise the Full Retirement Age for Social Security",
    url: "https://www.cbo.gov/budget-options/62966",
  },
  {
    key: "ohe",
    publisher: "Congressional Budget Office",
    title: "Option: Reduce Social Security Benefits for High Earners",
    url: "https://www.cbo.gov/budget-options/62964",
  },
  {
    key: "oun",
    publisher: "Congressional Budget Office",
    title: "Option: Establish a Uniform Social Security Benefit",
    url: "https://www.cbo.gov/budget-options/62965",
  },
  {
    key: "oin",
    publisher: "Congressional Budget Office",
    title:
      "Option: Use an Alternative Measure of Inflation to Index Social Security and Other Mandatory Programs",
    url: "https://www.cbo.gov/budget-options/62969",
  },
  {
    key: "odi",
    publisher: "Congressional Budget Office",
    title: "Option: Require Disability Insurance Applicants to Have Worked More in Recent Years",
    url: "https://www.cbo.gov/budget-options/62967",
  },
  {
    key: "opb",
    publisher: "Congressional Budget Office",
    title: "Option: Increase the Premiums Paid for Medicare Part B",
    url: "https://www.cbo.gov/budget-options/62957",
  },
  {
    key: "oma",
    publisher: "Congressional Budget Office",
    title: "Option: Modify Payments to Medicare Advantage Plans",
    url: "https://www.cbo.gov/budget-options/62962",
  },
  {
    key: "oop",
    publisher: "Congressional Budget Office",
    title: "Option: Reduce Payments for Hospital Outpatient Departments",
    url: "https://www.cbo.gov/budget-options/62961",
  },
  {
    key: "ogm",
    publisher: "Congressional Budget Office",
    title: "Option: Consolidate and Limit Medicare Payments for Graduate Medical Education",
    url: "https://www.cbo.gov/budget-options/62956",
  },
  {
    key: "obd",
    publisher: "Congressional Budget Office",
    title: "Option: Reduce Medicare’s Coverage of Bad Debt",
    url: "https://www.cbo.gov/budget-options/62955",
  },
  {
    key: "oag",
    publisher: "Congressional Budget Office",
    title: "Option: Raise the Age of Eligibility for Medicare to 67 (2018)",
    url: "https://www.cbo.gov/budget-options/54733",
  },
  {
    key: "ocg",
    publisher: "Congressional Budget Office",
    title: "Option: Increase the Tax Rates on Long-Term Capital Gains and Qualified Dividends",
    url: "https://www.cbo.gov/budget-options/62992",
  },
  {
    key: "osr",
    publisher: "Congressional Budget Office",
    title: "Option: Increase the Payroll Tax Rate for Social Security (2020)",
    url: "https://www.cbo.gov/budget-options/56861",
  },
  {
    key: "ohi",
    publisher: "Congressional Budget Office",
    title: "Option: Increase the Payroll Tax Rate for Medicare Hospital Insurance (2020)",
    url: "https://www.cbo.gov/budget-options/56860",
  },
  {
    key: "ogs",
    publisher: "Congressional Budget Office",
    title: "Option: Increase Excise Taxes on Motor Fuels and Adjust Them for Inflation",
    url: "https://www.cbo.gov/budget-options/63006",
  },
  {
    key: "otr",
    publisher: "Congressional Budget Office",
    title: "Option: Increase Tariff Rates",
    url: "https://www.cbo.gov/budget-options/63010",
  },
];

const numbers = new Map(sources.map((s, i) => [s.key, i + 1]));

/** Footnote number (1-based) for a source key. */
export function footnote(key: string): number {
  const n = numbers.get(key);
  if (n === undefined) throw new Error(`unknown source key: ${key}`);
  return n;
}

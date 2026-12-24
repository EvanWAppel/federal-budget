// Term definitions shown in tooltips, ported verbatim from the legacy page.
// Keyed by the id used in data-t / data-d attributes.

export interface Definition {
  title: string;
  text: string;
  sources: readonly string[];
}

export const definitions: Readonly<Record<string, Definition>> = {
  fy: {
    title: "Fiscal year",
    text: "The government’s accounting year. Fiscal 2026 ran from October 1, 2025 to September 30, 2026.",
    sources: ["mts"],
  },
  out: {
    title: "Outlays",
    text: "Money the government actually pays out during the year. This page uses “spending” and “outlays” to mean the same thing.",
    sources: ["mts"],
  },
  rec: {
    title: "Revenue",
    text: "Money the government collects, mostly from income taxes and payroll taxes. Treasury calls these receipts.",
    sources: ["mts"],
  },
  def: {
    title: "Deficit",
    text: "The amount by which spending exceeds revenue in a year. The government borrows to cover it, which adds to the debt. In 2026 it was 6.2% of GDP.",
    sources: ["glo", "rev"],
  },
  off: {
    title: "Offsetting receipts",
    text: "Money the government takes in that is counted as negative spending rather than as revenue. The $155 billion here is mostly agencies’ payments toward their own employees’ retirement, plus items such as offshore oil royalties.",
    sources: ["glo", "crs", "mts"],
  },
  gdp: {
    title: "GDP (gross domestic product)",
    text: "The value of final goods and services produced within the United States. Comparing budgets with GDP shows their size relative to the whole economy.",
    sources: ["bea"],
  },
  ss: {
    title: "Social Security",
    text: "Monthly benefits for retired workers, survivors and people with disabilities, funded mainly by payroll taxes. It pays 71.8 million people an average of $1,947 a month. CBO expects its retirement trust fund to run out in 2032.",
    sources: ["fun", "ssa", "ofr"],
  },
  mc: {
    title: "Medicare",
    text: "Federal health insurance for people 65 or older and some younger people with disabilities. It covers about 70 million people. This figure is net of premiums.",
    sources: ["hhs", "kff", "rev"],
  },
  nd: {
    title: "Defense",
    text: "The military activities of the Defense Department, nuclear weapons work at the Energy Department, and related security activities.",
    sources: ["fun"],
  },
  md: {
    title: "Medicaid",
    text: "Health coverage for people with limited income, run by states and paid for jointly by states and the federal government. It often covers nursing home care, which Medicare generally doesn’t. This is the federal share only.",
    sources: ["hhs", "cms"],
  },
  is: {
    title: "Income support",
    text: "Aid for people with low incomes, such as food, housing and disability assistance, plus unemployment benefits and federal employees’ pensions. The budget calls this category “income security”.",
    sources: ["fun", "crs"],
  },
  va: {
    title: "Veterans",
    text: "Health care, disability compensation, pensions, education and housing programs for veterans.",
    sources: ["fun"],
  },
  he: {
    title: "Other health",
    text: "Health spending outside Medicare and Medicaid, including children’s health insurance, marketplace insurance subsidies, medical research and disease prevention.",
    sources: ["fun", "mts"],
  },
  tr: {
    title: "Transportation",
    text: "Highways, transit, aviation and maritime programs, plus the Coast Guard and airport security.",
    sources: ["fun"],
  },
  ju: {
    title: "Justice and border",
    text: "Federal law enforcement, including border and immigration enforcement, plus courts, prisons and aid to local justice systems.",
    sources: ["fun", "crs"],
  },
  ed: {
    title: "Education and training",
    text: "Aid to schools and college students, job training and social services. Most public school funding comes from states and localities, not this budget.",
    sources: ["fun", "crs"],
  },
  fa: {
    title: "Foreign affairs",
    text: "Embassies and diplomacy, economic and humanitarian aid, military aid, and payments to international organizations.",
    sources: ["fun", "crs"],
  },
  sc: {
    title: "Science and space",
    text: "The National Science Foundation, NASA apart from aviation, and basic science at the Energy Department.",
    sources: ["fun"],
  },
  ot: {
    title: "Everything else",
    text: "Agriculture, disaster relief, natural resources, energy, commerce and general government, combined.",
    sources: ["fun", "crs"],
  },
  all: {
    title: "All other programs",
    text: "Transportation, justice, education, foreign affairs, science and everything else, less $155 billion in offsetting receipts.",
    sources: ["mts", "crs"],
  },
  it: {
    title: "Income tax",
    text: "Tax on income is charged in layers called brackets. In 2026 a single filer pays 10% on the first $12,400 of taxable income, 12% on the next layer, and so on up to 37%. A higher rate applies only to income inside its bracket.",
    sources: ["irs", "oit"],
  },
  b1: {
    title: "Bottom three brackets",
    text: "The 10%, 12% and 22% rates. In 2026 they cover taxable income up to $105,700 for a single filer. Nearly every taxpayer pays them on at least part of their income, including high earners, so they raise the most per point.",
    sources: ["irs", "oit"],
  },
  b2: {
    title: "Middle two brackets",
    text: "The 24% and 32% rates. In 2026 they cover taxable income from $105,700 to $256,225 for a single filer.",
    sources: ["irs", "oit"],
  },
  b3: {
    title: "Top two brackets",
    text: "The 35% and 37% rates. In 2026 they apply only to taxable income above $256,225 for a single filer, or $512,450 for a married couple.",
    sources: ["irs", "oit"],
  },
  cg: {
    title: "Capital gains tax",
    text: "Tax on profit from selling assets held more than a year, such as stocks, and on most dividends. The rates are 0%, 15% or 20% depending on income, lower than for wages. This lever moves all three together.",
    sources: ["ocg"],
  },
  sr: {
    title: "Social Security payroll tax",
    text: "A tax on wages that funds Social Security: 12.4%, half paid by the worker and half by the employer, up to a yearly wage cap. Most economists believe workers bear the employer’s half too, through lower pay.",
    sources: ["tpp", "cbb", "osr"],
  },
  hi: {
    title: "Medicare payroll tax",
    text: "A tax on all wages, with no cap, that funds Medicare hospital insurance: 2.9%, half paid by the worker and half by the employer. High earners pay an extra 0.9%, which this lever leaves alone.",
    sources: ["tpp", "cbb", "ohi"],
  },
  gs: {
    title: "Federal gas tax",
    text: "A federal tax of 18.4 cents a gallon on gasoline, unchanged since 1993, that mostly pays for highways. CBO’s estimate also raises the diesel tax by about a third more.",
    sources: ["ogs"],
  },
  fra: {
    title: "Full retirement age",
    text: "The age at which you can claim your full Social Security benefit, now 67. This raises it two months per birth year until it reaches 70 for people born in 1983 or later. You could still claim at 62, but for less. Benefits would fall about 10% for people born in the 1970s and 17% for those born in the 1980s.",
    sources: ["ofr"],
  },
  fm: {
    title: "Benefit formula",
    text: "Social Security replaces a larger share of pay for low earners than high earners. “Trim” lowers the share for earnings above a midpoint. “Flat” gives every new retiree the same base amount, tied to the poverty line. Under a flat benefit, the lowest earners gain and most others lose. Current recipients are not affected.",
    sources: ["ohe", "oun"],
  },
  col: {
    title: "Cost-of-living adjustment",
    text: "The yearly increase that keeps benefits up with inflation. This switches to the chained CPI, a measure that grows about 0.25 points a year slower. It applies to current recipients too. About a quarter of the savings come from other programs, such as veterans’ benefits.",
    sources: ["oin"],
  },
  di: {
    title: "Disability work requirement",
    text: "To get Social Security disability benefits, most workers over 30 must have worked 5 of the past 10 years. This would require 4 of the past 6 years, for new applicants only.",
    sources: ["odi"],
  },
  pb: {
    title: "Part B premium",
    text: "Part B covers doctor visits and outpatient care. The standard premium, $209.40 a month in 2027, covers about 25% of its cost and taxpayers cover most of the rest. This raises the share enrollees pay.",
    sources: ["opb"],
  },
  ma: {
    title: "Medicare Advantage",
    text: "Private plans that Medicare pays to cover enrollees instead of the traditional program. This cuts the benchmarks that set those payments. Enrollees would pay more out of pocket and get fewer extra benefits, on average.",
    sources: ["oma", "kff"],
  },
  op: {
    title: "Hospital outpatient prices",
    text: "Medicare pays hospital outpatient departments more than doctors’ offices for nearly identical services. This would pay both the same for services commonly done in offices.",
    sources: ["oop"],
  },
  gm: {
    title: "Teaching hospital payments",
    text: "Medicare pays hospitals extra for training new doctors. This replaces those payments with a grant that grows only with inflation.",
    sources: ["ogm"],
  },
  bd: {
    title: "Hospital bad debt",
    text: "When patients don’t pay their Medicare cost-sharing, Medicare reimburses hospitals and other facilities for 65% of it. This ends that.",
    sources: ["obd"],
  },
  ag: {
    title: "Medicare eligibility age",
    text: "Now 65. This raises it three months a year until it reaches 67. Net savings are small because many people aged 65 and 66 would move to Medicaid or subsidized insurance.",
    sources: ["oag"],
  },
  ptx: {
    title: "Payroll taxes",
    text: "Taxes on wages that fund Social Security and part of Medicare. Workers and employers each pay 6.2% for Social Security, up to a wage cap, and 1.45% for Medicare.",
    sources: ["tpp", "cbb"],
  },
  cap: {
    title: "Social Security wage cap",
    text: "Social Security tax applies only up to a yearly earnings limit: $184,500 in 2026 and $192,300 in 2027. Wages above it are exempt. This lever taxes all wages without raising the benefits of the people who pay more.",
    sources: ["cbb", "oca"],
  },
  co: {
    title: "Corporate income tax",
    text: "A 21% federal tax on corporate profits, meaning receipts minus costs such as wages, materials and interest. Many businesses, such as partnerships, don’t pay it. Their owners pay individual income tax instead.",
    sources: ["tpc", "oco"],
  },
  vt: {
    title: "Value-added tax (VAT)",
    text: "A tax on consumption collected in steps. Each business pays tax on its sales and gets credit for the tax already paid on its purchases, so the full tax lands on the final sale to a consumer. More than 160 countries have one. The U.S. does not.",
    sources: ["tpv", "tpi", "ovt"],
  },
  cb: {
    title: "Carbon tax",
    text: "A charge on greenhouse gas emissions. It raises the price of burning fossil fuels and of goods that depend on them, to encourage lower emissions. A $40-a-ton tax would add about 36 cents to a gallon of gasoline.",
    sources: ["tpb", "ocb"],
  },
  cu: {
    title: "Tariffs",
    text: "Taxes on imported goods, also called customs duties. The importing company pays at the border, but the cost often reaches consumers through higher prices. CBO puts the average rate at about 10%, up from about 2% in 2024. Higher rates also shrink imports.",
    sources: ["crt", "usf", "otf", "otr"],
  },
  ir: {
    title: "Net interest and rates",
    text: "Net interest is what the government pays on its debt minus the interest it receives. It depends mostly on interest rates and on how much debt the public holds, $32.4 trillion at the end of fiscal 2026.",
    sources: ["nip", "gao"],
  },
  oth: {
    title: "Other revenue",
    text: "Excise taxes such as the gas tax, unemployment insurance taxes, estate and gift taxes, other retirement contributions and miscellaneous receipts.",
    sources: ["mts"],
  },
  nt: {
    title: "New taxes",
    text: "The value-added tax and carbon tax you have switched on. Neither exists at the federal level today.",
    sources: ["ovt", "ocb"],
  },
};

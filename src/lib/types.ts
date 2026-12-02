export type ContractStatus = 'Estimation' | 'Signé' | 'Payé';
export type DocumentKind =
	| 'AEM'
	| 'Contrat'
	| 'Fiche de paie'
	| 'Congé Spectacle'
	| 'Déclaration Guso'
	| 'Notification ARE'
	| 'Autre';

export type Company = {
	id: string;
	name: string;
	legalName: string;
	contactName: string;
	email: string;
	phone: string;
	address: string;
	postalCode: string;
	city: string;
	siren: string;
	siret: string;
	ape: string;
	legalCategory: string;
	activityLabel: string;
	color: string;
	/** Optional short name starting contract titles (default: initials of the name). */
	shortName?: string;
	source: string;
	sourceUpdatedAt: string;
	notes: string;
};

export type Project = {
	id: string;
	companyId: string;
	name: string;
	role: string;
	location: string;
	startDate: string;
	endDate: string;
	notes: string;
};

export type ContractDocument = {
	id: string;
	contractId: string;
	kind: DocumentKind;
	fileName: string;
	originalFileName: string;
	storedName: string;
	mimeType: string;
	size: number;
	pageStart: number;
	pageEnd: number;
	uploadedAt: string;
	extractedTextPreview: string;
	extractedFields: Partial<ContractFields>;
	analysisNotes: string[];
};

export type ContractFields = {
	companyId: string;
	projectId: string;
	title: string;
	startDate: string;
	endDate: string;
	hours: number;
	cachets: number;
	employmentStatus: string;
	netSalary: number;
	taxableNetSalary: number;
	grossSalary: number;
	contributions: number;
	netHourlyRate: number;
	grossHourlyRate: number;
	status: ContractStatus;
	/** Date the documents were checked against the contract (shows a ✓); empty = not checked. */
	verifiedAt?: string;
	/** Only an author-rights contract (no work contract, no payslip): never counted as worked days. */
	authorOnly?: boolean;
	notes: string;
};

export type Contract = ContractFields & {
	id: string;
	documentIds: string[];
	/** Computed on read (see netEstimate.ts) while no payslip gives the real net. */
	estimatedNetSalary?: number;
	estimatedTaxableNetSalary?: number;
	netEstimateBasis?: string;
	createdAt: string;
	updatedAt: string;
};

export type FutureContractAmountType = 'employerCost' | 'gross' | 'net';

export type FutureContract = {
	id: string;
	companyName: string;
	amount: number;
	amountType: FutureContractAmountType;
	estimatedHours: number;
	notes: string;
};

export type MonthlyInfo = {
	month: string;
	periodId: string;
	congeSpectacle: number;
	realIndemnity: number;
	dailyIndemnity: number;
	notes: string;
};

export type IntermittencePeriod = {
	id: string;
	label: string;
	status: 'Estimation' | 'Notifie' | 'Archive';
	admissionDate: string;
	indemnizationStartDate: string;
	anniversaryDate: string;
	referenceStartDate: string;
	referenceEndDate: string;
	hours: number;
	cachets: number;
	grossSalary: number;
	dailyAllowance: number;
	waitingDays: number;
	salaryFranchiseDays: number;
	congeFranchiseDays: number;
	sourceFileName: string;
	sourceStoredName: string;
	sourceTextPreview: string;
	analysisNotes: string[];
	createdAt: string;
	updatedAt: string;
	notes: string;
};

export type RoyaltySource = 'SACEM' | 'SACD' | 'SCAM' | 'Droits directs' | 'Autre';
export type RoyaltyStatus = 'Attendu' | 'Reçu' | 'Déclaré';
export type WorkKind = 'Musique' | 'Spectacle vivant' | 'Audiovisuel' | 'Texte' | 'Autre';

export type DeclarationStatus = 'À déclarer' | 'Déclarée' | 'Confirmée';
/** What the film is: decides the society (documentary → SCAM, staged → SACD, concert → SACEM). */
export type WorkFormat = 'Documentaire' | 'Mise en scène' | 'Concert' | 'Autre';

/** Registration of a work with a collecting society (SACEM, SACD, SCAM). */
export type WorkDeclaration = {
	society: RoyaltySource;
	status: DeclarationStatus;
	/** Date the declaration was sent. */
	date: string;
	/** Reference given by the society (n° d'œuvre, ISAN…). */
	reference: string;
	notes: string;
};

export type AuthorWork = {
	id: string;
	title: string;
	kind: WorkKind;
	society: RoyaltySource;
	reference: string;
	coAuthors: string;
	sharePercent: number;
	depositDate: string;
	notes: string;
	/** Producer who pays the rights (from the cession contract or the statements). */
	producer: string;
	/** Gross rights promised by the cession contract(s), avenants included (0 = unknown). */
	promisedAmount: number;
	/** How the promised amount was found (contract, schedule…). */
	promisedNotes: string;
	/** Contract documents already read for this work (so they are not parsed again). */
	sourceDocumentIds: string[];
	/** Project of the shooting contracts (payslips) linked to this work. */
	projectId: string;
	/** Salary promised by the contract (gross) and number of cachets (0 = unknown). */
	promisedSalary: number;
	promisedCachets: number;
	/** Remaining cachets set aside: probably already worked, to check later. */
	remainingSetAside?: boolean;
	salaryNotes: string;
	salaryChecked: boolean;
	/** Declarations of the work to the societies. */
	declarations: WorkDeclaration[];
	format: WorkFormat | '';
};

/** One line of a collecting society statement (SACD…): a broadcast or use of a work. */
export type RoyaltyLine = {
	title: string;
	workId: string;
	broadcaster: string;
	/** "07/05/2023" or "15/04/2025-09/05/2025". */
	period: string;
	/** Broadcasts (or views for replay). */
	count: number;
	duration: string;
	/** DIFF (TV broadcast), COPIE_PR (private copy), TVR (replay)… */
	mode: string;
	country: string;
	/** Rights for this line, after the society's own fee. */
	amount: number;
	societyFee: number;
	sharePercent: number;
	/** Column codes: BA (bande-annonce), EXT (extrait), CPLT (complément), SOLDE; type of rights on stage. */
	flags: string;
	/** Producer of the show (stage performances). */
	producer: string;
	/** Work code given by the society (SACEM "code de l'œuvre"…). */
	workCode?: string;
};

export type RoyaltyPayment = {
	id: string;
	source: RoyaltySource;
	payerName: string;
	workId: string;
	label: string;
	paymentDate: string;
	grossAmount: number;
	withheldContributions: number;
	netAmount: number;
	contributionsWithheld: boolean;
	status: RoyaltyStatus;
	notes: string;
	/** Net imposable printed on the statement (0 when unknown). */
	taxableAmount: number;
	/** Attached statement (stored like contract documents). */
	fileName: string;
	storedName: string;
	/** Detail of the statement (broadcasts per work), when the statement lists them. */
	lines: RoyaltyLine[];
};

/** A Congés Spectacles (Audiens) payment statement: holiday pay, taxable in the year paid. */
export type CongesPayment = {
	id: string;
	paymentDate: string;
	season: string;
	grossAmount: number;
	netAmount: number;
	taxableAmount: number;
	withheldTax: number;
	days: number;
	fileName: string;
	storedName: string;
	notes: string;
};

/** France Travail letters other than the admission notification (statements, tax certificates…). */
export type FranceTravailDocument = {
	id: string;
	kind: 'Relevé de situation' | 'Attestation fiscale' | 'Fin de droits' | 'Courrier';
	/** Date of the letter. */
	date: string;
	fileName: string;
	storedName: string;
	summary: string;
	/** Attestation fiscale: income year and taxable amount to report (1AP), tax withheld. */
	year: string;
	amount: number;
	withheldTax: number;
	/** Relevé de situation: months covered (AAAA-MM). */
	months: string[];
};

export type TaxYearSettings = {
	/** Deduction bounds for the 10 % flat professional-expenses allowance of that income year. */
	flatDeductionMin: number;
	flatDeductionMax: number;
	/** Taxable unemployment benefits from France Travail's yearly tax certificate (0 = estimate). */
	unemploymentTaxable: number;
	/** Taxable Congés Spectacles indemnities from the Audiens certificate (0 = estimate). */
	congesSpectaclesTaxable: number;
	/** Income tax already withheld at source during the year (PAS). */
	withheldAtSource: number;
	/** Actual professional expenses ("frais réels"). */
	mileageKm: number;
	mileageRate: number;
	meals: number;
	equipment: number;
	otherExpenses: number;
	notes: string;
};

export type AppSettings = {
	referenceStartDate: string;
	targetHours: number;
	annex: 'Annexe 8';
	minDailyAllowance: number;
	smicHourlyGross: number;
	annex8SalaryCoefficient: number;
	annex8HoursCoefficient: number;
	annex8FixedCoefficient: number;
	monthlyWorkDayDivisor: number;
	monthlyShiftCoefficient: number;
	pmss: number;
	cumulPmssMultiplier: number;
	transatEmail: string;
	ghsApiBaseUrl: string;
	ghsApiToken: string;
	ghsSyncEnabled: boolean;
	ghsLastSyncAt: string;
	ghsLastSyncStatus: string;
	activePeriodId: string;
	remoteBaseUrl: string;
	remoteSyncEnabled: boolean;
	remoteLastSyncAt: string;
	remoteLastSyncStatus: string;
	driveImportFolder: string;
	driveImportedFileIds: string[];
	taxYears: Record<string, TaxYearSettings>;
};

export type AppData = {
	version: 1;
	updatedAt: string;
	companies: Company[];
	projects: Project[];
	contracts: Contract[];
	documents: ContractDocument[];
	periods: IntermittencePeriod[];
	futureContracts: FutureContract[];
	monthlyInfos: MonthlyInfo[];
	works: AuthorWork[];
	royalties: RoyaltyPayment[];
	congesPayments: CongesPayment[];
	franceTravailDocs: FranceTravailDocument[];
	settings: AppSettings;
};

export type MonthlyStats = {
	month: string;
	label: string;
	hours: number;
	cachets: number;
	/** Includes the estimated net of contracts without payslip. */
	netSalary: number;
	/** Net of the payslips received only. */
	paidNetSalary: number;
	/** Part of netSalary that is estimated (contracts without payslip). */
	estimatedNetPart: number;
	taxableNetSalary: number;
	grossSalary: number;
	contributions: number;
	contributionRate: number;
	netHourlyRate: number;
	grossHourlyRate: number;
	contractCount: number;
	workedDaysEstimate: number;
	estimatedDailyAllowance: number;
	estimatedIndemnity: number;
	realIndemnity: number;
	congeSpectacle: number;
	totalIncomeEstimated: number;
	totalIncomeReal: number;
};

export type PeriodStats = {
	monthCount: number;
	hours: number;
	cachets: number;
	netSalary: number;
	taxableNetSalary: number;
	grossSalary: number;
	contributions: number;
	contributionRate: number;
	netHourlyRate: number;
	grossHourlyRate: number;
	contractCount: number;
	workedDaysEstimate: number;
	estimatedIndemnity: number;
	realIndemnity: number;
	congeSpectacle: number;
	totalIncomeEstimated: number;
	totalIncomeReal: number;
};

export type CompanySearchResult = {
	id: string;
	score: number;
	name: string;
	legalName: string;
	siren: string;
	siret: string;
	ape: string;
	address: string;
	postalCode: string;
	city: string;
	legalCategory: string;
	activityLabel: string;
	employeeRange: string;
	isEmployer: boolean;
	isAssociation: boolean;
	isEntrepreneurSpectacle: boolean;
	sourceUpdatedAt: string;
	sourceUrl: string;
};

export type CompanySuggestion = {
	contractId: string;
	siret: string;
	result: CompanySearchResult;
};

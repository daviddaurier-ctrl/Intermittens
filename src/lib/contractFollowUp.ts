import type { AppData, AuthorWork } from '$lib/types';

const round2 = (value: number) => Math.round(value * 100) / 100;

export type SalaryFollowUp = {
	promisedSalary: number;
	promisedCachets: number;
	paidSalary: number;
	paidCachets: number;
	remainingSalary: number;
	remainingCachets: number;
	/** True when the contract gives only a salary amount: cachets counted at 250 € each. */
	cachetsEstimated: boolean;
	contracts: number;
	state: 'ok' | 'partial' | 'over' | 'unknown';
};

/** Salary promised by the cession contract vs what the payslips of the project show. */
export function salaryFollowUp(data: AppData, work: AuthorWork): SalaryFollowUp | undefined {
	if (!work.projectId || (!work.promisedSalary && !work.promisedCachets)) return undefined;
	// Only work actually paid counts: a contract backed by a payslip, an AEM or a Guso declaration.
	// A signed contract alone (or an author contract) is a promise, not cachets already worked.
	const paidKinds = new Set(['Fiche de paie', 'AEM', 'Déclaration Guso']);
	const contracts = data.contracts.filter(
		(contract) =>
			contract.projectId === work.projectId &&
			!contract.authorOnly &&
			!/technicien/i.test(contract.employmentStatus) &&
			(contract.status === 'Payé' ||
				data.documents.some((document) => document.contractId === contract.id && paidKinds.has(document.kind)))
	);
	const paidSalary = round2(contracts.reduce((total, contract) => total + contract.grossSalary, 0));
	const paidCachets = contracts.reduce((total, contract) => total + (contract.cachets || 0), 0);
	const remainingSalary = round2(work.promisedSalary - paidSalary);
	// No cachet count in the contract: split the promised salary (author rights excluded) in 250 € days.
	const cachetsEstimated = !work.promisedCachets && work.promisedSalary > 0;
	const promisedCachets = work.promisedCachets || (cachetsEstimated ? Math.round(work.promisedSalary / 250) : 0);
	const remainingCachets = cachetsEstimated
		? Math.max(0, Math.round(remainingSalary / 250))
		: promisedCachets
			? promisedCachets - paidCachets
			: 0;
	const state =
		remainingSalary < -0.5 || remainingCachets < 0
			? 'over'
			: remainingSalary <= 0.5 && remainingCachets <= 0
				? 'ok'
				: 'partial';
	return {
		promisedSalary: work.promisedSalary,
		promisedCachets,
		paidSalary,
		paidCachets,
		remainingSalary,
		remainingCachets,
		cachetsEstimated,
		contracts: contracts.length,
		state
	};
}

export function workForProject(data: AppData, projectId: string) {
	return projectId ? data.works.find((work) => work.projectId === projectId) : undefined;
}

/** Cachets promised by the signed contracts but not yet worked (no payslip yet). */
export function remainingContractWork(data: AppData, setAside = false) {
	return data.works
		.filter((work) => Boolean(work.remainingSetAside) === setAside)
		.filter((work) => !isPastProject(data, work.projectId))
		.map((work) => ({ work, followUp: salaryFollowUp(data, work) }))
		.filter(({ followUp }) => followUp && followUp.promisedCachets && followUp.remainingCachets > 0)
		.map(({ work, followUp }) => ({
			id: work.id,
			title: work.title,
			producer: work.producer,
			cachets: followUp!.remainingCachets,
			estimated: followUp!.cachetsEstimated,
			hours: followUp!.remainingCachets * 12,
			salary: Math.max(0, followUp!.remainingSalary)
		}));
}

/** A project whose last contract started more than a year ago is over: nothing left "à faire". */
function isPastProject(data: AppData, projectId: string) {
	const dates = data.contracts
		.filter((contract) => contract.projectId === projectId && contract.startDate)
		.map((contract) => contract.startDate)
		.sort();
	const last = dates.at(-1);
	if (!last) return false;
	const yearAgo = new Date();
	yearAgo.setFullYear(yearAgo.getFullYear() - 1);
	return last < yearAgo.toISOString().slice(0, 10);
}

<script lang="ts">
	import { base } from '$app/paths';

	import type { IntermittensState } from '$lib/app/state.svelte';
	import DateInput from '$lib/components/DateInput.svelte';
	import { formatCurrency, formatDate, formatNumber, formatPreciseCurrency } from '$lib/format';
	import { buildHoursOutlook, contractRecognizedHours } from '$lib/stats';
	import type { Contract } from '$lib/types';
	import { remainingContractWork } from '$lib/contractFollowUp';

	let { state }: { state: IntermittensState } = $props();

	// Recap of every contract since the start of the current ARE period.
	let outlook = $derived(buildHoursOutlook(state.appData));
	let recapRows = $derived(
		state.appData.contracts
			.filter(
				(c) =>
					!c.authorOnly &&
					c.startDate &&
					(!outlook.periodStart || c.startDate >= outlook.periodStart) &&
					(!outlook.anniversary || c.startDate <= outlook.anniversary)
			)
			.sort((a, b) => a.startDate.localeCompare(b.startDate))
	);
	const today = new Date().toISOString().slice(0, 10);
	let recapDone = $derived(recapRows.filter((c) => c.startDate <= today));
	let recapTotals = $derived({
		cachets: recapDone.reduce((t, c) => t + (c.cachets || 0), 0),
		hours: recapDone.reduce((t, c) => t + contractRecognizedHours(c), 0),
		gross: recapDone.reduce((t, c) => t + (c.grossSalary || 0), 0),
		net: recapDone.reduce((t, c) => t + (c.netSalary || 0), 0)
	});
	function recapRole(c: Contract) {
		const s = c.employmentStatus || '';
		if (/\bson\b|sonore/i.test(s)) return 'Son';
		if (/technicien|monteur/i.test(s)) return 'Montage';
		if (/artiste|réalisat/i.test(s)) return 'Réalisation';
		return '—';
	}
	function recapLabel(c: Contract) {
		return c.title.replace(/ · [a-zéû]+ \d{4}$/i, '');
	}
	function recapDates(c: Contract) {
		return c.endDate && c.endDate !== c.startDate
			? `${formatDate(c.startDate)} → ${formatDate(c.endDate)}`
			: formatDate(c.startDate);
	}
	let remainingWork = $derived(remainingContractWork(state.appData));
	let setAsideWork = $derived(remainingContractWork(state.appData, true));
	function toggleSetAside(id: string) {
		const work = state.appData.works.find((w) => w.id === id);
		if (!work) return;
		work.remainingSetAside = !work.remainingSetAside;
		state.touch();
	}
</script>

<section class="panel are-recap">
	<div class="panel-heading">
		<h3>Depuis ma dernière ARE</h3>
	</div>
	<p class="panel-subtitle">
		{#if outlook.periodStart}Période du {formatDate(outlook.periodStart)} au {formatDate(outlook.anniversary)} (date anniversaire) ·&nbsp;
		{/if} <strong>{formatNumber(recapTotals.hours, 0)} h</strong> sur {outlook.target} h
	</p>
	<div class="are-recap-scroll">
		<table class="are-recap-table">
			<thead>
				<tr>
					<th>Dates</th>
					<th>Employeur · projet</th>
					<th>Fonction</th>
					<th class="num">Cachets</th>
					<th class="num">Heures</th>
					<th class="num">Brut</th>
					<th class="num">Net</th>
				</tr>
			</thead>
			<tbody>
				{#each recapRows as c}
					<tr class:future={c.startDate > today}>
						<td>{recapDates(c)}</td>
						<td>
							<button type="button" class="link-button" onclick={() => { state.selectedContractId = c.id; state.activeTab = 'contrats'; }}>{recapLabel(c)}</button>
						</td>
						<td>{recapRole(c)}</td>
						<td class="num">{c.cachets || '–'}</td>
						<td class="num">{formatNumber(contractRecognizedHours(c), 0)}</td>
						<td class="num">{c.grossSalary ? formatCurrency(c.grossSalary) : '–'}</td>
						<td class="num">{c.netSalary ? formatCurrency(c.netSalary) : '–'}</td>
					</tr>
				{/each}
			</tbody>
			<tfoot>
				<tr>
					<td colspan="3">Total réalisé</td>
					<td class="num">{recapTotals.cachets}</td>
					<td class="num">{formatNumber(recapTotals.hours, 0)} h</td>
					<td class="num">{formatCurrency(recapTotals.gross)}</td>
					<td class="num">{formatCurrency(recapTotals.net)}</td>
				</tr>
			</tfoot>
		</table>
	</div>
</section>

<section class="view-grid two-columns">
	<section class="panel">
		<div class="panel-heading">
			<h3>Ma période ARE (paramètres)</h3>
		</div>
		<p class="panel-subtitle">
			L'« Annexe 8 » est le régime des techniciens intermittents (l'Annexe 10 celui des artistes).
			Ici sont rangées tes notifications France Travail et les dates de ta période d'indemnisation.
		</p>
		<div class="search-box">
			<div class="panel-heading">
				<h4>Historique intermittence</h4>
				<label class="file-button" title="Analyser une notification ARE">
					Notification ARE
					<input
						type="file"
						accept=".pdf,.txt,.md,application/pdf,text/*"
						onchange={(event) => {
							event.stopPropagation();
							state.uploadAreNotification(event);
						}}
					/>
				</label>
			</div>
			{#if state.areUploadState}
				<p class="analysis-note">{state.areUploadState}</p>
			{/if}
			<div class="form-grid tight">
				<label class="wide">
					<span>Année d’intermittence active</span>
					<select
						value={state.appData.settings.activePeriodId}
						onchange={(event) => state.selectPeriod(event.currentTarget.value)}
					>
						<option value="">Global / sans compartiment</option>
						{#each state.appData.periods as period}
							<option value={period.id}>{period.label}</option>
						{/each}
					</select>
				</label>
				{#if state.activePeriod}
					<label>
						<span>Libellé</span>
						<input bind:value={state.activePeriod.label} />
					</label>
					<label>
						<span>Statut</span>
						<select bind:value={state.activePeriod.status}>
							<option value="Estimation">Estimation</option>
							<option value="Notifie">Notifié</option>
							<option value="Archive">Archivé</option>
						</select>
					</label>
					<label>
						<span>Admission</span>
						<DateInput bind:value={state.activePeriod.admissionDate} />
					</label>
					<label>
						<span>Début indemnisation</span>
						<DateInput bind:value={state.activePeriod.indemnizationStartDate} />
					</label>
					<label>
						<span>Date anniversaire</span>
						<DateInput bind:value={state.activePeriod.anniversaryDate} />
					</label>
					<label>
						<span>Allocation journalière</span>
						<input
							type="number"
							min="0"
							step="0.01"
							bind:value={state.activePeriod.dailyAllowance}
						/>
					</label>
					<label>
						<span>Référence début</span>
						<DateInput bind:value={state.activePeriod.referenceStartDate} />
					</label>
					<label>
						<span>Référence fin</span>
						<DateInput bind:value={state.activePeriod.referenceEndDate} />
					</label>
					<label>
						<span>Heures retenues</span>
						<input type="number" min="0" step="0.25" bind:value={state.activePeriod.hours} />
					</label>
					<label>
						<span>Salaire brut retenu</span>
						<input type="number" min="0" step="0.01" bind:value={state.activePeriod.grossSalary} />
					</label>
					<label>
						<span>Délai attente</span>
						<input type="number" min="0" step="1" bind:value={state.activePeriod.waitingDays} />
					</label>
					<label>
						<span>Franchise salaire</span>
						<input
							type="number"
							min="0"
							step="1"
							bind:value={state.activePeriod.salaryFranchiseDays}
						/>
					</label>
					<label>
						<span>Franchise congés</span>
						<input
							type="number"
							min="0"
							step="1"
							bind:value={state.activePeriod.congeFranchiseDays}
						/>
					</label>
					<label class="wide">
						<span>Notes période</span>
						<textarea rows="2" bind:value={state.activePeriod.notes}></textarea>
					</label>
					{#if state.activePeriod.sourceStoredName}
						<a
							class="wide ghost-button"
							href={`${base}/api/periods/${state.activePeriod.id}/document`}
							target="_blank"
							rel="noreferrer"
						>
							Vérifier le courrier source
						</a>
					{/if}
					<button
						class="wide danger"
						type="button"
						onclick={() => state.activePeriod && state.removePeriod(state.activePeriod.id)}
					>
						Supprimer cette notification ARE
					</button>
				{/if}
			</div>
		</div>

		<div class="formula-box">
			<span>{state.activePeriod ? `Synthèse ${state.activePeriod.label}` : 'Synthèse globale'}</span
			>
			<strong>
				{formatNumber(state.periodStats.hours, 0)} h · {formatCurrency(
					state.periodStats.grossSalary
				)}
				brut
			</strong>
			<small>
				{formatNumber(state.periodStats.contractCount, 1)} contrats · {formatCurrency(
					state.periodStats.netSalary
				)}
				net · {formatCurrency(state.periodStats.realIndemnity)} ARE réelle · {formatCurrency(
					state.periodStats.congeSpectacle
				)}
				congés spectacle
			</small>
		</div>

		<div class="month-focus">
			<div>
				<span>Total réel</span>
				<strong>{formatCurrency(state.periodStats.totalIncomeReal)}</strong>
			</div>
			<div>
				<span>Total estimé</span>
				<strong>{formatCurrency(state.periodStats.totalIncomeEstimated)}</strong>
			</div>
			<div>
				<span>Cotisations</span>
				<strong>
					{formatCurrency(state.periodStats.contributions)} · {formatNumber(
						state.periodStats.contributionRate,
						1
					)}
					%
				</strong>
			</div>
			<div>
				<span>Taux moyen brut</span>
				<strong>{formatPreciseCurrency(state.periodStats.grossHourlyRate)}</strong>
			</div>
		</div>

		<div class="form-grid tight">
			<label>
				<span>Début période référence</span>
				<DateInput bind:value={state.appData.settings.referenceStartDate} />
			</label>
			<label>
				<span>Objectif heures</span>
				<input type="number" min="0" step="1" bind:value={state.appData.settings.targetHours} />
			</label>
			<label>
				<span>AJ minimale</span>
				<input
					type="number"
					min="0"
					step="0.01"
					bind:value={state.appData.settings.minDailyAllowance}
				/>
			</label>
			<label>
				<span>SMIC horaire brut</span>
				<input
					type="number"
					min="0"
					step="0.01"
					bind:value={state.appData.settings.smicHourlyGross}
				/>
			</label>
			<label>
				<span>Coeff salaire</span>
				<input
					type="number"
					min="0"
					step="0.01"
					bind:value={state.appData.settings.annex8SalaryCoefficient}
				/>
			</label>
			<label>
				<span>Coeff heures</span>
				<input
					type="number"
					min="0"
					step="0.01"
					bind:value={state.appData.settings.annex8HoursCoefficient}
				/>
			</label>
			<label>
				<span>Coeff fixe</span>
				<input
					type="number"
					min="0"
					step="0.01"
					bind:value={state.appData.settings.annex8FixedCoefficient}
				/>
			</label>
			<label>
				<span>Diviseur jours</span>
				<input
					type="number"
					min="1"
					step="1"
					bind:value={state.appData.settings.monthlyWorkDayDivisor}
				/>
			</label>
			<label>
				<span>Coeff décalage</span>
				<input
					type="number"
					min="0"
					step="0.01"
					bind:value={state.appData.settings.monthlyShiftCoefficient}
				/>
			</label>
			<label>
				<span>PMSS</span>
				<input type="number" min="0" step="1" bind:value={state.appData.settings.pmss} />
			</label>
			<label>
				<span>Plafond cumul</span>
				<input
					type="number"
					min="0"
					step="0.01"
					bind:value={state.appData.settings.cumulPmssMultiplier}
				/>
			</label>
		</div>

		<div class="formula-box">
			<span>Projection</span>
			<strong>{formatPreciseCurrency(state.dailyAllowance)} / jour</strong>
			<small>
				{formatNumber(state.reference.hours, 0)} h · {formatCurrency(state.reference.grossSalary)} brut
				·
				{state.reference.contractCount} contrats
			</small>
		</div>

		<div class="sync-card">
			<div class="panel-heading">
				<h3>Hébergement données</h3>
				<div class="button-row">
					<button type="button" onclick={state.cleanupUnusedFiles}>Clean fichiers</button>
					<a href="https://benjamin.kuperberg.fr/intermittens" target="_blank" rel="noreferrer">
						Ouvrir
					</a>
				</div>
			</div>
			<p class="sync-note">
				Travail local, données distantes: une fois activée, la sauvegarde locale pousse le JSON et
				les uploads vers le serveur hébergé.
			</p>
			{#if state.cleanupFilesState}
				<p class="analysis-note">{state.cleanupFilesState}</p>
			{/if}
			<div class="form-grid tight">
				<label class="wide">
					<span>URL serveur</span>
					<input bind:value={state.appData.settings.remoteBaseUrl} />
				</label>
				<label>
					<span>Synchro distante</span>
					<select bind:value={state.appData.settings.remoteSyncEnabled}>
						<option value={false}>Non</option>
						<option value={true}>Oui</option>
					</select>
				</label>
				<label>
					<span>Dernière synchro</span>
					<input readonly value={state.appData.settings.remoteLastSyncAt || 'Jamais'} />
				</label>
				<label class="wide">
					<span>Statut serveur</span>
					<textarea rows="2" bind:value={state.appData.settings.remoteLastSyncStatus}></textarea>
				</label>
			</div>
		</div>

		<div class="sync-card">
			<div class="panel-heading">
				<h3>Transat-GHS</h3>
				<button
					type="button"
					onclick={state.checkGhsSync}
					disabled={state.syncState === 'checking'}
				>
					{state.syncState === 'checking' ? 'Vérification...' : 'Tester'}
				</button>
			</div>
			<p class="sync-note">
				GHS propose des APIs Contrats/Paies activables en option. La synchro automatique nécessite
				les identifiants API fournis par GHS; l’app ne tente pas de se connecter à Transat avec ton
				mot de passe.
			</p>
			<div class="form-grid tight">
				<label>
					<span>Email Transat</span>
					<input type="email" bind:value={state.appData.settings.transatEmail} />
				</label>
				<label>
					<span>Synchro active</span>
					<select bind:value={state.appData.settings.ghsSyncEnabled}>
						<option value={false}>Non</option>
						<option value={true}>Oui</option>
					</select>
				</label>
				<label class="wide">
					<span>URL API GHS</span>
					<input
						placeholder="Fourni par GHS / partenaire"
						bind:value={state.appData.settings.ghsApiBaseUrl}
					/>
				</label>
				<label class="wide">
					<span>Jeton API GHS</span>
					<input type="password" bind:value={state.appData.settings.ghsApiToken} />
				</label>
				<label class="wide">
					<span>Dernier statut</span>
					<textarea rows="3" bind:value={state.appData.settings.ghsLastSyncStatus}></textarea>
				</label>
			</div>
		</div>
	</section>

	<section class="panel">
		<div class="panel-heading">
			<h3>Contrats à venir</h3>
			<button type="button" title="Ajouter un contrat à venir" onclick={state.addFutureContract}
				>+</button
			>
		</div>

		{#if remainingWork.length || setAsideWork.length}
			<div class="remaining-work">
				<strong>D'après tes contrats signés</strong>
				<ul>
					{#each remainingWork as item}
						<li>
							Il te reste <strong>{item.cachets} cachet{item.cachets > 1 ? 's' : ''}</strong>
							(≈ {item.hours} h{item.salary ? `, ${formatCurrency(item.salary)} brut` : ''}) à faire avec
							{item.producer || 'le producteur'} pour <em>{item.title}</em>{#if item.estimated} <small title="Le contrat ne donne qu'un montant : découpé en cachets de 250 €, promis jusqu'au bulletin">(promis, base 250 €/cachet)</small>{/if}
							<button type="button" class="set-aside-toggle" title="Probablement déjà fait : mettre de côté" onclick={() => toggleSetAside(item.id)}>Mettre de côté</button>
						</li>
					{/each}
				</ul>
				{#if setAsideWork.length}
					<details class="set-aside-work">
						<summary>Mis de côté, à vérifier plus tard ({setAsideWork.length}) — non comptés</summary>
						<ul>
							{#each setAsideWork as item}
								<li>
									{item.cachets} cachet{item.cachets > 1 ? 's' : ''} avec {item.producer || 'le producteur'} pour <em>{item.title}</em>
									<button type="button" class="set-aside-toggle" onclick={() => toggleSetAside(item.id)}>Remettre</button>
								</li>
							{/each}
						</ul>
					</details>
				{/if}
			</div>
		{/if}

		<div class="future-list">
			{#each state.appData.futureContracts as future}
				<article class="future-item">
					<div class="form-grid tight">
						<label class="wide">
							<span>Compagnie</span>
							<input bind:value={future.companyName} />
						</label>
						<label>
							<span>Montant</span>
							<input type="number" min="0" step="0.01" bind:value={future.amount} />
						</label>
						<label>
							<span>Type</span>
							<select bind:value={future.amountType}>
								<option value="employerCost">Coût employeur</option>
								<option value="gross">Brut</option>
								<option value="net">Net</option>
							</select>
						</label>
						<label>
							<span>Heures estimées</span>
							<input type="number" min="0" step="0.25" bind:value={future.estimatedHours} />
						</label>
						<label class="wide">
							<span>Notes</span>
							<textarea rows="2" bind:value={future.notes}></textarea>
						</label>
						<div class="button-row wide">
							<button
								class="danger"
								type="button"
								onclick={() => state.removeFutureContract(future)}
							>
								Supprimer
							</button>
						</div>
					</div>
				</article>
			{/each}
			{#if state.appData.futureContracts.length === 0}
				<p class="empty">Aucun contrat à venir.</p>
			{/if}
		</div>
	</section>
</section>

<style>
	.remaining-work { margin-bottom: 12px; padding: 10px 12px; border-radius: 12px; background: rgba(91, 123, 224, 0.1); }
	.remaining-work ul { margin: 6px 0 0; padding-left: 18px; }
	.remaining-work li { margin: 3px 0; }
</style>

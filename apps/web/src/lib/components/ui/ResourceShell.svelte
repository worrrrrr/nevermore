<!-- src/lib/components/ui/ResourceShell.svelte -->
<script lang="ts">
	import type { Snippet } from 'svelte';
	import { Plus, Search } from '@lucide/svelte';

	let {
		title,
		description = '',
		search = $bindable(''),
		searchPlaceholder = 'ค้นหารายการ...',
		createLabel = 'สร้างใหม่',
		createHref,
		oncreate,
		isEmpty = false,
		emptyTitle = 'ยังไม่มีรายการ',
		emptyDescription = 'เริ่มต้นสร้างรายการแรกเพื่อใช้งานใน Workspace ของคุณ',
		children
	}: {
		title: string;
		description?: string;
		search?: string;
		searchPlaceholder?: string;
		createLabel?: string;
		createHref?: string;
		oncreate?: () => void;
		isEmpty?: boolean;
		emptyTitle?: string;
		emptyDescription?: string;
		children: Snippet;
	} = $props();
</script>

<section class="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-6 py-8">
	<!-- ส่วนหัวโล่งๆ ไม่มีกรอบล้อม -->
	<div class="flex flex-wrap items-end justify-between gap-4">
		<div class="space-y-1">
			<h1 class="text-lg font-semibold tracking-tight text-text-primary">{title}</h1>
			{#if description}
				<p class="text-xs text-text-secondary">{description}</p>
			{/if}
		</div>

		<div class="flex items-center gap-2">
			<!-- ช่องกรองข้อมูลแบบคลีน -->
			<label class="flex items-center gap-2 rounded-lg border border-border-default bg-surface-inset px-2.5 py-1.5 text-xs text-text-muted transition-colors focus-within:border-border-strong">
				<Search class="size-3.5 shrink-0" />
				<input
					type="search"
					bind:value={search}
					placeholder={searchPlaceholder}
					class="w-36 border-none bg-transparent p-0 text-xs text-text-primary placeholder:text-text-muted focus:ring-0 focus:outline-none sm:w-48"
				/>
			</label>

			{#if createHref}
				<a
					href={createHref}
					class="inline-flex items-center gap-1.5 rounded-lg bg-text-primary px-3 py-1.5 text-xs font-medium text-surface-base transition-opacity hover:opacity-90"
				>
					<Plus class="size-3.5" />
					<span>{createLabel}</span>
				</a>
			{:else if oncreate}
				<button
					type="button"
					onclick={oncreate}
					class="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-text-primary px-3 py-1.5 text-xs font-medium text-surface-base transition-opacity hover:opacity-90"
				>
					<Plus class="size-3.5" />
					<span>{createLabel}</span>
				</button>
			{/if}
		</div>
	</div>

	<!-- เนื้อหาหลัก หรือ Empty State -->
	{#if isEmpty}
		<div class="flex flex-col items-center justify-center rounded-panel border border-dashed border-border-default py-16 text-center">
			<p class="text-sm font-medium text-text-primary">{emptyTitle}</p>
			<p class="mt-1 max-w-xs text-xs text-text-muted">{emptyDescription}</p>
			{#if oncreate}
				<button
					type="button"
					onclick={oncreate}
					class="mt-4 inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border-default bg-surface-elevated px-3 py-1.5 text-xs font-medium text-text-primary transition-colors hover:bg-surface-hover"
				>
					<Plus class="size-3.5" />
					<span>{createLabel}</span>
				</button>
			{/if}
		</div>
	{:else}
		{@render children()}
	{/if}
</section>

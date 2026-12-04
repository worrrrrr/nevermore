<!-- src/lib/components/ui/CommandSearchModal.svelte -->
<script lang="ts">
	import { goto } from '$app/navigation';
	import {
		Search,
		MessageSquare,
		FolderKanban,
		Bot,
		FileText,
		Sparkles,
		Wrench,
		CornerDownLeft,
		X
	} from '@lucide/svelte';
	import { getSidebarData } from '#lib/stores/data.remote.ts';

	let { open = $bindable(false) }: { open?: boolean } = $props();

	interface SearchEntry {
		id: string;
		group: string;
		label: string;
		hint?: string;
		href: string;
		kind: 'chat' | 'project' | 'agent' | 'nav';
	}

	let queryText = $state('');
	let selectedIndex = $state(0);
	let inputEl = $state<HTMLInputElement | null>(null);
	let cachedData = $state<{
		chats: { id: string; title: string }[];
		projects: { id: string; name: string }[];
		agents: { id: string; name: string; model: string }[];
	}>({ chats: [], projects: [], agents: [] });

	const STATIC_NAV: SearchEntry[] = [
		{ id: 'nav-projects', group: 'Pages', label: 'ไปหน้า Projects', href: '/project', kind: 'nav' },
		{ id: 'nav-agents', group: 'Pages', label: 'ไปหน้า Agents', href: '/agent', kind: 'nav' },
		{ id: 'nav-prompts', group: 'Pages', label: 'ไปหน้า Prompts', href: '/prompt', kind: 'nav' },
		{ id: 'nav-skills', group: 'Pages', label: 'ไปหน้า Skills', href: '/skill', kind: 'nav' },
		{ id: 'nav-tools', group: 'Pages', label: 'ไปหน้า Tools', href: '/tools', kind: 'nav' }
	];

	// โหลดข้อมูลล่าสุดเมื่อเปิดหน้าต่างค้นหา และโฟกัสช่องพิมพ์ทันที
	$effect(() => {
		if (open) {
			queryText = '';
			selectedIndex = 0;
			queueMicrotask(() => inputEl?.focus());
			getSidebarData()
				.then((res) => {
					cachedData = res;
				})
				.catch(() => {});
		}
	});

	const results = $derived.by<SearchEntry[]>(() => {
		const q = queryText.trim().toLowerCase();
		const dynamicEntries: SearchEntry[] = [
			...cachedData.chats.map((c) => ({
				id: `chat-${c.id}`,
				group: 'Chats',
				label: c.title,
				href: `/chat/${c.id}`,
				kind: 'chat' as const
			})),
			...cachedData.projects.map((p) => ({
				id: `proj-${p.id}`,
				group: 'Projects',
				label: p.name,
				href: `/project/${p.id}`,
				kind: 'project' as const
			})),
			...cachedData.agents.map((a) => ({
				id: `agent-${a.id}`,
				group: 'Agents',
				label: a.name,
				hint: a.model,
				href: `/agent/${a.id}`,
				kind: 'agent' as const
			})),
			...STATIC_NAV
		];

		if (!q) return dynamicEntries.slice(0, 12);
		return dynamicEntries.filter(
			(item) =>
				item.label.toLowerCase().includes(q) ||
				(item.hint && item.hint.toLowerCase().includes(q)) ||
				item.group.toLowerCase().includes(q)
		);
	});

	// รีเซ็ตแถวที่เลือกกลับไปบนสุดเมื่อพิมพ์คำค้นใหม่
	$effect(() => {
		void queryText;
		selectedIndex = 0;
	});

	async function selectEntry(entry: SearchEntry | undefined) {
		if (!entry) return;
		open = false;
		await goto(entry.href);
	}

	function handleInputKeydown(e: KeyboardEvent) {
		if (e.key === 'Escape') {
			e.preventDefault();
			open = false;
		} else if (e.key === 'ArrowDown') {
			e.preventDefault();
			if (results.length > 0) selectedIndex = (selectedIndex + 1) % results.length;
		} else if (e.key === 'ArrowUp') {
			e.preventDefault();
			if (results.length > 0) selectedIndex = (selectedIndex - 1 + results.length) % results.length;
		} else if (e.key === 'Enter') {
			e.preventDefault();
			void selectEntry(results[selectedIndex]);
		}
	}
</script>

{#if open}
	<div
		class="fixed inset-0 z-(--z-modal) flex items-start justify-center px-4 pt-[14dvh]"
		role="dialog"
		aria-modal="true"
		aria-label="ค้นหาด่วน"
	>
		<button
			type="button"
			aria-label="ปิดหน้าต่างค้นหา"
			onclick={() => (open = false)}
			class="fixed inset-0 bg-black/45 backdrop-blur-[2px]"
		></button>

		<div class="relative z-10 flex w-full max-w-lg flex-col overflow-hidden rounded-panel border border-border-default bg-surface-elevated shadow-floating">
			<!-- ช่องพิมพ์ค้นหา -->
			<div class="flex items-center gap-2.5 border-b border-border-subtle px-3.5 py-2.5">
				<Search class="size-4 shrink-0 text-text-muted" />
				<input
					bind:this={inputEl}
					bind:value={queryText}
					onkeydown={handleInputKeydown}
					type="text"
					placeholder="ค้นหาแชท, โปรเจกต์, Agent หรือเมนู..."
					class="w-full border-none bg-transparent p-0 text-sm text-text-primary placeholder:text-text-muted focus:ring-0 focus:outline-none"
				/>
				<button type="button" onclick={() => (open = false)} class="icon-btn size-6" aria-label="ปิด">
					<X class="size-3.5" />
				</button>
			</div>

			<!-- รายการผลลัพธ์ -->
			<div class="scrollbar-thin max-h-80 space-y-0.5 overflow-y-auto p-1.5">
				{#each results as item, idx (item.id)}
					<button
						type="button"
						onmouseenter={() => (selectedIndex = idx)}
						onclick={() => selectEntry(item)}
						data-active={selectedIndex === idx}
						class="nav-item justify-between py-2"
					>
						<span class="flex min-w-0 items-center gap-2.5">
							{#if item.kind === 'chat'}
								<MessageSquare class="size-4 shrink-0 text-text-muted" />
							{:else if item.kind === 'project'}
								<FolderKanban class="size-4 shrink-0 text-text-muted" />
							{:else if item.kind === 'agent'}
								<Bot class="size-4 shrink-0 text-accent" />
							{:else if item.href === '/prompt'}
								<FileText class="size-4 shrink-0 text-text-muted" />
							{:else if item.href === '/skill'}
								<Sparkles class="size-4 shrink-0 text-text-muted" />
							{:else}
								<Wrench class="size-4 shrink-0 text-text-muted" />
							{/if}
							<span class="truncate text-text-primary">{item.label}</span>
						</span>

						<span class="flex shrink-0 items-center gap-2 text-[11px] text-text-muted">
							{#if item.hint}
								<span>{item.hint}</span>
							{:else}
								<span>{item.group}</span>
							{/if}
							{#if selectedIndex === idx}
								<CornerDownLeft class="size-3 text-text-secondary" />
							{/if}
						</span>
					</button>
				{:else}
					<div class="py-8 text-center text-xs text-text-muted">
						ไม่พบผลลัพธ์สำหรับ "{queryText}"
					</div>
				{/each}
			</div>
		</div>
	</div>
{/if}

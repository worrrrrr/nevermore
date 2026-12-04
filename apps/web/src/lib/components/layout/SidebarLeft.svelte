<!-- src/lib/components/layout/SidebarLeft.svelte -->
<script lang="ts">
	import { page } from '$app/state';
	import { goto } from '$app/navigation';
	import {
		PanelLeft,
		Plus,
		Search,
		ChevronRight,
		FolderKanban,
		MessageSquare,
		Bot,
		FileText,
		Sparkles,
		Wrench,
		Pin
	} from '@lucide/svelte';
	import { getSidebarData, startNewChat } from '#lib/stores/data.remote.ts';

	let { open = $bindable(true) }: { open?: boolean } = $props();

	type LeftTab = 'chats' | 'agents' | 'library';

	let searchQuery = $state('');
	let activeTab = $state<LeftTab>('chats');

	// เปลี่ยน Tab อัตโนมัติให้ตรงกับ URL ที่เปิดอยู่
	$effect(() => {
		const p = page.url.pathname;
		if (p.startsWith('/agent')) activeTab = 'agents';
		else if (p.startsWith('/prompt') || p.startsWith('/skill') || p.startsWith('/tools')) {
			activeTab = 'library';
		}
	});

	const LIBRARY_LINKS = [
		{ href: '/prompt', label: 'Prompts', desc: 'คลังเทมเพลตคำสั่ง', icon: FileText },
		{ href: '/skill', label: 'Skills', desc: 'ชุดความสามารถเฉพาะทาง', icon: Sparkles },
		{ href: '/tools', label: 'Tools', desc: 'เครื่องมือและ MCP', icon: Wrench }
	] as const;

	async function handleNewChat() {
		try {
			const chat = await startNewChat({ title: 'New Chat', projectId: null, agentId: null });
			await goto(`/chat/${chat.id}`);
		} catch {
			await goto('/chat');
		}
	}
</script>

<!-- ตอนปิด (!open): ซ่อนเส้นขอบ (border-transparent) และใช้พื้นหลังเดียวกับหน้าหลัก (bg-transparent) -->
<aside
	class="flex h-full shrink-0 flex-col transition-all duration-200 {open
		? 'w-sidebar-left border-r border-(--color-border-default) bg-surface-subtle'
		: 'w-12 border-r border-transparent bg-transparent'}"
>
	<!-- Header: ปุ่ม PanelLeft อยู่ซ้ายสุดพิกัดเดิมตลอดเวลา -->
	<header class="flex h-(--spacing-header) shrink-0 items-center gap-2.5 px-3">
		<button
			type="button"
			onclick={() => (open = !open)}
			class="icon-btn"
			aria-label={open ? 'ซ่อนแถบด้านซ้าย' : 'แสดงแถบด้านซ้าย'}
			title={open ? 'ซ่อนแถบด้านซ้าย (Ctrl+B)' : 'แสดงแถบด้านซ้าย (Ctrl+B)'}
		>
			<PanelLeft class="size-4" />
		</button>

		{#if open}
			<a
				href="/"
				class="truncate text-base font-semibold tracking-tight text-text-primary"
			>
				NeverMore
			</a>
		{/if}
	</header>

	<!-- เนื้อหาทั้งหมดแสดงเฉพาะตอนเปิด (open === true) -->
	{#if open}
		<div class="scrollbar-thin flex flex-1 flex-col gap-3 overflow-y-auto px-2.5 py-2">
			<!-- 1. ปุ่ม + New Chat -->
			<button
				type="button"
				onclick={handleNewChat}
				class="flex w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-(--color-accent) px-3 py-2 text-xs font-semibold text-(--color-text-inverse) transition-colors hover:bg-(--color-accent-hover)"
			>
				<Plus class="size-4" />
				<span>New Chat</span>
			</button>

			<!-- 2. ช่อง Search -->
			<label class="flex items-center gap-2 rounded-lg border border-(--color-border-default) bg-(--color-surface-inset) px-2.5 py-1.5 text-xs text-text-muted focus-within:border-(--color-border-strong)">
				<Search class="size-3.5 shrink-0" />
				<input
					type="search"
					bind:value={searchQuery}
					placeholder="ค้นหาแชท โปรเจกต์ Agent..."
					class="w-full border-none bg-transparent p-0 text-xs text-text-primary placeholder:text-text-muted focus:ring-0 focus:outline-none"
				/>
			</label>

			<!-- 3. หมวด Projects (พับเก็บได้ + ลิงก์ไป /project) -->
			<svelte:boundary>
				{@const sidebar = await getSidebarData()}
				{@const q = searchQuery.trim().toLowerCase()}
				{@const filteredProjects = sidebar.projects.filter((p) =>
					p.name.toLowerCase().includes(q)
				)}
				{@const filteredChats = sidebar.chats.filter((c) =>
					c.title.toLowerCase().includes(q)
				)}
				{@const filteredAgents = sidebar.agents.filter((a) =>
					a.name.toLowerCase().includes(q)
				)}

				<details open class="group">
					<summary class="flex cursor-pointer list-none items-center justify-between rounded-md px-1.5 py-1 text-[11px] font-semibold tracking-wider text-text-muted uppercase select-none hover:text-text-primary">
						<span class="flex items-center gap-1">
							<ChevronRight class="size-3.5 transition-transform duration-150 in-open:rotate-90" />
							<span>Projects</span>
						</span>
						<a
							href="/project"
							onclick={(e) => e.stopPropagation()}
							class="rounded p-0.5 hover:bg-(--color-surface-hover) hover:text-text-primary"
							title="จัดการโปรเจกต์ทั้งหมด"
						>
							<Plus class="size-3.5" />
						</a>
					</summary>

					<div class="mt-1 space-y-0.5 pl-1">
						<a
							href="/project"
							data-active={page.url.pathname === '/project'}
							class="nav-item"
						>
							<FolderKanban class="size-3.5 shrink-0" />
							<span class="truncate">โปรเจกต์ทั้งหมด</span>
						</a>

						{#each filteredProjects as proj (proj.id)}
							<a
								href="/project/{proj.id}"
								data-active={page.url.pathname === `/project/${proj.id}`}
								class="nav-item"
							>
								<span class="size-1.5 shrink-0 rounded-full bg-(--color-accent)"></span>
								<span class="truncate">{proj.name}</span>
							</a>
						{/each}
					</div>
				</details>

				<!-- 4. Segmented Tabs 3 อัน (Chats | Agents | Library) -->
				<div class="grid grid-cols-3 gap-1 rounded-lg bg-(--color-surface-inset) p-1">
					{#each [
						{ id: 'chats', label: 'Chats' },
						{ id: 'agents', label: 'Agents' },
						{ id: 'library', label: 'Library' }
					] as tab (tab.id)}
						<button
							type="button"
							onclick={() => (activeTab = tab.id as LeftTab)}
							class="cursor-pointer rounded-md py-1 text-xs font-medium transition-colors {activeTab === tab.id
								? 'bg-(--color-surface-elevated) text-text-primary shadow-2xs'
								: 'text-text-secondary hover:text-text-primary'}"
						>
							{tab.label}
						</button>
					{/each}
				</div>

				<!-- รายการตาม Tab ที่เลือก -->
				<div class="flex-1 space-y-0.5">
					{#if activeTab === 'chats'}
						<a
							href="/chat"
							data-active={page.url.pathname === '/chat'}
							class="nav-item"
						>
							<MessageSquare class="size-3.5 shrink-0" />
							<span class="truncate">แชททั้งหมด</span>
						</a>

						{#each filteredChats as chat (chat.id)}
							<a
								href="/chat/{chat.id}"
								data-active={page.url.pathname === `/chat/${chat.id}`}
								class="nav-item justify-between"
							>
								<span class="truncate">{chat.title}</span>
								{#if chat.isPinned}
									<Pin class="size-3 shrink-0 text-(--color-accent)" />
								{/if}
							</a>
						{:else}
							<p class="px-2.5 py-2 text-xs text-text-muted">ยังไม่มีประวัติแชท</p>
						{/each}

					{:else if activeTab === 'agents'}
						<a
							href="/agent"
							data-active={page.url.pathname === '/agent'}
							class="nav-item font-semibold text-(--color-accent)"
						>
							<Plus class="size-3.5 shrink-0" />
							<span class="truncate">จัดการ / สร้าง Agent</span>
						</a>

						{#each filteredAgents as agent (agent.id)}
							<a
								href="/agent/{agent.id}"
								data-active={page.url.pathname === `/agent/${agent.id}`}
								class="nav-item justify-between"
							>
								<span class="flex min-w-0 items-center gap-2">
									<Bot class="size-3.5 shrink-0" />
									<span class="truncate">{agent.name}</span>
								</span>
								<span class="shrink-0 text-[10px] text-text-muted">{agent.model}</span>
							</a>
						{:else}
							<p class="px-2.5 py-2 text-xs text-text-muted">ยังไม่มี Agent ที่สร้างไว้</p>
						{/each}

					{:else}
						{#each LIBRARY_LINKS as item (item.href)}
							{@const Icon = item.icon}
							<a
								href={item.href}
								data-active={page.url.pathname.startsWith(item.href)}
								class="nav-item"
							>
								<Icon class="size-3.5 shrink-0" />
								<div class="min-w-0">
									<div class="truncate">{item.label}</div>
									<div class="truncate text-[10px] text-text-muted">{item.desc}</div>
								</div>
							</a>
						{/each}
					{/if}
				</div>

				{#snippet pending()}
					<div class="space-y-1 pt-2 text-xs text-text-muted">
						<p class="px-2">กำลังโหลดเมนู...</p>
					</div>
				{/snippet}

				{#snippet failed()}
					<!-- Fallback Navigation กรณีที่ยังไม่ได้รัน database.ts ให้ยังกดเปลี่ยนหน้าได้ครบ -->
					<div class="space-y-0.5 pt-1">
						<a href="/project" class="nav-item"><FolderKanban class="size-3.5" /><span>Projects</span></a>
						<a href="/chat" class="nav-item"><MessageSquare class="size-3.5" /><span>Chats</span></a>
						<a href="/agent" class="nav-item"><Bot class="size-3.5" /><span>Agents</span></a>
						{#each LIBRARY_LINKS as item (item.href)}
							{@const Icon = item.icon}
							<a href={item.href} class="nav-item"><Icon class="size-3.5" /><span>{item.label}</span></a>
						{/each}
					</div>
				{/snippet}
			</svelte:boundary>
		</div>
		
	
		{/if}
	
</aside>

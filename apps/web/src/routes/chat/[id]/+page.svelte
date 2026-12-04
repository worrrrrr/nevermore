<!-- src/routes/chat/[id]/+page.svelte -->
<script lang="ts">
	import ChatComposer from '#lib/components/ui/ChatComposer.svelte';
	import { getChatSession, getSidebarData, persistMessages } from '#lib/stores/data.remote.ts';

	let { params } = $props();

	const session = $derived(await getChatSession(params.id));
	const sidebar = $derived(await getSidebarData());

	let draft = $state('');
	let selectedModel = $state('llama3.2');
	let sending = $state(false);

	async function handleSendMessage(text: string) {
		sending = true;
		try {
			await persistMessages({
				chatId: session.chat.id,
				messages: [
					{
						id: crypto.randomUUID(),
						parentId: session.messages.at(-1)?.id ?? null,
						role: 'user',
						content: text,
						parts: [{ type: 'text', text }],
						attachments: [],
						usage: {},
						model: selectedModel
					}
				]
			});
		} finally {
			sending = false;
		}
	}
</script>

<div class="flex min-h-full flex-1 flex-col">
	<!-- คอลัมน์ข้อความตรงกลาง กว้างเท่ากับกล่อง Composer (48rem) เหลือพื้นที่ขาวซ้าย-ขวาเยอะๆ -->
	<div class="mx-auto flex w-full max-w-(--spacing-composer-max) flex-1 flex-col gap-6 px-4 pt-4 pb-10">
		{#each session.messages as msg (msg.id)}
			{#if msg.role === 'user'}
				<!-- ฝั่ง User: Pill โค้งมนสีอ่อนชิดขวา สะอาดตา -->
				<div class="ml-auto max-w-[80%] rounded-2xl bg-(--color-surface-inset) px-4 py-2.5 text-sm leading-relaxed text-(--color-text-primary)">
					{msg.content}
				</div>
			{:else}
				<!-- ฝั่ง Assistant: ไม่มีกรอบกล่อง วางบนพื้นหลังโล่งๆ เหมือน image.png -->
				<article class="prose prose-sm max-w-none text-sm leading-7 text-(--color-text-primary)">
					{msg.content}
				</article>
			{/if}
		{/each}
	</div>

	<!-- กล่องพิมพ์ติดด้านล่างเสมอ (Floating Bottom Dock) -->
	<div class="sticky bottom-0 bg-gradient-to-t from-(--color-surface-base) via-(--color-surface-base) to-transparent pt-3 pb-4">
		<ChatComposer
			bind:value={draft}
			projectId={session.chat.projectId}
			agentId={session.chat.agentId}
			bind:model={selectedModel}
			projects={sidebar.projects}
			agents={sidebar.agents}
			loading={sending}
			placeholder="ถามต่อ หรือพิมพ์คำสั่งเพิ่มเติม..."
			onsubmit={handleSendMessage}
		/>
	</div>
</div>

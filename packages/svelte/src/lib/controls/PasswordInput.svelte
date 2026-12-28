<script lang="ts">
	import EyeIcon from '@lucide/svelte/icons/eye';
	import EyeOffIcon from '@lucide/svelte/icons/eye-off';
	import {
		PasswordInput as Root,
		PasswordInputControl,
		PasswordInputToggle
	} from '@ui-sdk/svelte/password-input';

	interface Props {
		value?: string;
		/** Names the button that shows what was typed, like "Show password". */
		revealLabel: string;
		/** `new-password` where one is chosen, so the browser offers to make one. */
		autocomplete?: 'current-password' | 'new-password';
		required?: boolean;
		minlength?: number;
		'aria-label'?: string;
	}

	let {
		value = $bindable(''),
		revealLabel,
		autocomplete = 'current-password',
		required,
		minlength,
		...rest
	}: Props = $props();
</script>

<Root bind:value {autocomplete} {required} class="relative w-full">
	<PasswordInputControl class="w-full pe-10" {minlength} {...rest} />
	<PasswordInputToggle
		aria-label={revealLabel}
		class="miral-iconbutton absolute! inset-y-0 end-1 my-auto"
	>
		{#snippet children(state)}
			{#if state.visible}<EyeOffIcon aria-hidden="true" />{:else}<EyeIcon aria-hidden="true" />{/if}
		{/snippet}
	</PasswordInputToggle>
</Root>

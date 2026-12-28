<script lang="ts">
	import { EntryView } from '../../../lib';

	let values = $state<Record<string, string>>({ email: '', password: '' });
	let done = $state('');
</script>

<EntryView
	title="Sign in"
	fields={[
		{ name: 'email', label: 'Email', type: 'email', autocomplete: 'username', required: true },
		{
			name: 'password',
			label: 'Password',
			type: 'password',
			autocomplete: 'current-password',
			reveal: 'Show password',
			hint: 'Anything but "wrong".',
			required: true
		}
	]}
	bind:values
	submit={async ({ password }) => {
		if (password === 'wrong') throw new Error();
		done = 'You are signed in.';
	}}
	errorText={() => 'The email or password is wrong.'}
	submitLabel="Sign in"
	{done}
	links={[{ href: '/status', label: 'Forgot your password?' }]}
/>

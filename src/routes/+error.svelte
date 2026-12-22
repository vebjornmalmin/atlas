<script>
  import {page} from '$app/state';
  import Rescue from '../lib/safety/Rescue.svelte';
</script>
<Rescue error={page.error} />

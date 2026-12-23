<script lang="ts">
const { count }: { count: number | string } = $props();
const isOne = count == 1;
</script>

<p>{isOne}</p>

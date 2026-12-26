<script setup lang="ts">
withDefaults(
  defineProps<{
    value: boolean;
    disabled?: boolean;
    variant?: 'yellow' | 'green';
  }>(),
  { disabled: false, variant: 'yellow' }
);

const emit = defineEmits<{ (e: 'toggle'): void }>();

function onClick() {
  emit('toggle');
}
</script>

<template>
  <button
    type="button"
    role="switch"
    :aria-checked="value"
    :class="['sw', { on: value, green: variant === 'green', disabled: disabled }]"
    :disabled="disabled"
    @click.stop="onClick"
  />
</template>

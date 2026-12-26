<script setup lang="ts">
import { computed } from 'vue';

const props = withDefaults(defineProps<{ kind: string; size?: number }>(), { size: 68 });

const BG: Record<string, [string, string]> = {
  camera: ['#F3EFE8', '#E6DFD3'],
  headset: ['#EAF1FB', '#D5E4FA'],
  keyboard: ['#E8F6F0', '#D0EDE1'],
  lamp: ['#FFF3E0', '#FFE1B8'],
  figure: ['#F0EDFB', '#E0D9F8'],
  coffee: ['#F5EFE8', '#E9DCCB'],
  monitor: ['#ECEFF5', '#D9E0EE'],
  skate: ['#FFF0EB', '#FFDBD0']
};

const ART: Record<string, string> = {
  camera:
    '<rect x="14" y="22" width="36" height="24" rx="5" fill="#2C313C"/><rect x="23" y="17" width="14" height="6" rx="2" fill="#2C313C"/><circle cx="32" cy="34" r="9" fill="#E5E7EB"/><circle cx="32" cy="34" r="6" fill="#3B82F6"/><circle cx="30" cy="32" r="2" fill="#BFDBFE"/><rect x="18" y="26" width="5" height="3" rx="1" fill="#FFD500"/>',
  headset:
    '<path d="M19 36v-6a13 13 0 0126 0v6" fill="none" stroke="#1F2937" stroke-width="5" stroke-linecap="round"/><rect x="14" y="31" width="9" height="16" rx="4.5" fill="#374151"/><rect x="41" y="31" width="9" height="16" rx="4.5" fill="#374151"/><rect x="16.5" y="33" width="4" height="12" rx="2" fill="#60A5FA"/><rect x="43.5" y="33" width="4" height="12" rx="2" fill="#60A5FA"/>',
  keyboard:
    '<rect x="10" y="21" width="44" height="24" rx="4" fill="#374151"/><g fill="#F9FAFB"><rect x="14" y="25" width="5.5" height="3.6" rx="1"/><rect x="21.5" y="25" width="5.5" height="3.6" rx="1"/><rect x="29" y="25" width="5.5" height="3.6" rx="1"/><rect x="36.5" y="25" width="5.5" height="3.6" rx="1"/><rect x="14" y="30" width="5.5" height="3.6" rx="1"/><rect x="21.5" y="30" width="5.5" height="3.6" rx="1"/><rect x="29" y="30" width="5.5" height="3.6" rx="1"/><rect x="36.5" y="30" width="5.5" height="3.6" rx="1"/></g><rect x="23" y="38" width="16" height="3.6" rx="1" fill="#FFD500"/>',
  lamp:
    '<rect x="24" y="14" width="16" height="4" rx="2" fill="#78350F"/><path d="M26 18h12l3 6H23l3-6z" fill="none" stroke="#92400E" stroke-width="2"/><rect x="20" y="24" width="24" height="22" rx="4" fill="#F59E0B"/><rect x="23" y="27" width="18" height="16" rx="3" fill="#FEF3C7"/><rect x="18" y="45" width="28" height="4" rx="2" fill="#78350F"/>',
  figure:
    '<rect x="23" y="12" width="18" height="14" rx="3" fill="#FFFFFF" stroke="#4F46E5" stroke-width="2"/><rect x="27" y="17" width="10" height="4" rx="1" fill="#4F46E5"/><rect x="21" y="28" width="22" height="16" rx="3" fill="#4F46E5"/><rect x="15" y="29" width="5" height="15" rx="2" fill="#FBBF24"/><rect x="44" y="29" width="5" height="15" rx="2" fill="#FBBF24"/><rect x="23" y="44" width="7" height="10" rx="1.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5"/><rect x="34" y="44" width="7" height="10" rx="1.5" fill="#FFFFFF" stroke="#4F46E5" stroke-width="1.5"/>',
  coffee:
    '<rect x="19" y="12" width="26" height="36" rx="4" fill="#B45309"/><rect x="22" y="16" width="20" height="9" rx="2" fill="#FDE68A"/><rect x="25" y="28" width="14" height="5" rx="2" fill="#3B2314"/><path d="M32 33v5" stroke="#3B2314" stroke-width="2"/><rect x="25" y="38" width="14" height="9" rx="2" fill="#FFFFFF"/><rect x="15" y="47" width="34" height="4" rx="1" fill="#78350F"/>',
  monitor:
    '<rect x="11" y="16" width="42" height="28" rx="3" fill="#1F2937"/><rect x="14" y="19" width="36" height="22" rx="1.5" fill="#3B82F6"/><path d="M17 36l9-9 7 6 12-12" stroke="#93C5FD" stroke-width="2.5" fill="none"/><rect x="29" y="44" width="6" height="6" fill="#4B5563"/><rect x="21" y="49" width="22" height="3" rx="1.5" fill="#374151"/>',
  skate:
    '<g transform="rotate(-25 32 32)"><rect x="12" y="26" width="40" height="12" rx="6" fill="#F97316"/><rect x="20" y="28" width="10" height="8" rx="1" fill="#FDE047"/><circle cx="20" cy="42" r="4" fill="#1F2937"/><circle cx="44" cy="42" r="4" fill="#1F2937"/></g>'
};

const bg = computed(() => BG[props.kind] || ['#F1F3F7', '#E3E7EF']);
const art = computed(() => ART[props.kind] || ART.box || ART.camera);
const gid = computed(() => `pg_${props.kind}_${Math.floor(Math.random() * 1e7)}`);
</script>

<template>
  <svg
    :width="size"
    :height="size"
    viewBox="0 0 64 64"
    :style="{ borderRadius: '10px', display: 'block', flexShrink: 0 }"
    aria-hidden="true"
  >
    <defs>
      <linearGradient :id="gid" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" :stop-color="bg[0]" />
        <stop offset="1" :stop-color="bg[1]" />
      </linearGradient>
    </defs>
    <rect width="64" height="64" :fill="`url(#${gid})`" />
    <g v-html="art"></g>
  </svg>
</template>

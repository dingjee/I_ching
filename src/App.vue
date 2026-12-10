<script setup lang="ts">
import { computed, onMounted, ref, watchEffect } from "vue";
import { isLocale, languages, preferredLocale, rememberLocale, translations } from "./i18n";
import { drawHexagram, flipLine, readHexagram, type Hexagram } from "./yijing";

const locale = ref(preferredLocale());
const copy = computed(() => translations[locale.value]);
const ordinal = computed(() => new Intl.NumberFormat(locale.value, { minimumIntegerDigits: 2 }));

watchEffect(() => {
  document.documentElement.lang = locale.value;
});

const hexagram = ref<Hexagram>();
const activeLine = ref<number>();
const pending = ref(false);
const failed = ref(false);
const announcement = ref("");
const displayLines = computed(() =>
  hexagram.value?.lines.map((line, position) => ({ ...line, position })).reverse() ?? [],
);

async function update(position?: number, nextLocale = locale.value) {
  if (pending.value) return;

  const current = hexagram.value;
  const switching = nextLocale !== locale.value;
  pending.value = true;
  failed.value = false;

  try {
    if (current && position !== undefined) {
      const next = await flipLine(nextLocale, current.pattern, position);
      hexagram.value = next;
      activeLine.value = position;
      announcement.value = copy.value.changed(
        next.name,
        copy.value.linePositions[position],
        next.lines[position].yang ? copy.value.yang : copy.value.yin,
      );
    } else {
      const next = switching && current
        ? await readHexagram(nextLocale, current.pattern)
        : await drawHexagram(nextLocale, current?.pattern);
      if (switching) {
        locale.value = nextLocale;
        rememberLocale(nextLocale);
      } else {
        activeLine.value = undefined;
      }
      hexagram.value = next;
      announcement.value = copy.value.drawn(next.name);
    }
  } catch (error) {
    console.error(error);
    failed.value = true;
  } finally {
    pending.value = false;
  }
}

async function changeLocale(event: Event) {
  const select = event.target as HTMLSelectElement;
  const requested = select.value;
  if (isLocale(requested) && requested !== locale.value) {
    await update(undefined, requested);
  }
  select.value = locale.value;
}

onMounted(() => update());
</script>

<template>
  <header class="masthead">
    <div class="frame masthead-inner">
      <div class="brand">
        <span class="brand-mark" aria-hidden="true">
          <i></i><i></i><i></i><i></i><i></i><i></i>
        </span>
        <span>I Ching</span>
      </div>
      <div class="masthead-actions">
        <select
          class="language-select"
          :aria-label="copy.language"
          :aria-disabled="pending"
          :value="locale"
          @change="changeLocale"
        >
          <option v-for="language in languages" :key="language.locale" :value="language.locale" :lang="language.locale">
            {{ language.label }}
          </option>
        </select>
        <button class="draw-button" type="button" :aria-disabled="pending" @click="update()">
          <span class="draw-icon" aria-hidden="true">↻</span>
          {{ failed && !hexagram ? copy.retry : copy.draw }}
        </button>
      </div>
    </div>
  </header>

  <main class="frame main" :aria-busy="pending">
    <p v-if="failed" class="status" role="alert">{{ copy.error }}</p>
    <p v-else-if="!hexagram" class="status" role="status">{{ copy.loading }}</p>
    <div v-if="hexagram" class="reading">
      <section class="diagram-card" aria-labelledby="hexagram-title">
        <div class="ordinal">{{ copy.ordinal(ordinal.format(hexagram.ordinal)) }}</div>
        <h1 id="hexagram-title">{{ hexagram.name }}</h1>
        <div class="trigrams">
          <span><small>{{ copy.upper }}</small>{{ hexagram.upper.name }} · {{ hexagram.upper.alias }}</span>
          <span><small>{{ copy.lower }}</small>{{ hexagram.lower.name }} · {{ hexagram.lower.alias }}</span>
        </div>

        <div class="lines" role="group" :aria-label="copy.diagramHint">
          <button
            v-for="line in displayLines"
            :key="line.position"
            class="line-button"
            :class="{ 'trigram-start': line.position === 2, active: line.position === activeLine }"
            type="button"
            :aria-disabled="pending"
            :aria-label="copy.flip(copy.linePositions[line.position], line.yang ? copy.yang : copy.yin, line.yang ? copy.yin : copy.yang)"
            @click="update(line.position)"
          >
            <span class="line-position" aria-hidden="true">{{ copy.linePositions[line.position] }}</span>
            <span class="line-shape" :class="{ yang: line.yang }" aria-hidden="true"><i></i><i></i></span>
            <span class="polarity" aria-hidden="true">{{ line.yang ? copy.yang : copy.yin }}</span>
          </button>
        </div>
        <p class="diagram-hint">{{ copy.diagramHint }}</p>
      </section>

      <article class="text">
        <section class="judgment" aria-labelledby="gua-text">
          <h2 id="gua-text">{{ copy.guaText }}</h2>
          <dl>
            <div class="passage judgment-main">
              <dt>{{ copy.judgment }}</dt>
              <dd>{{ hexagram.judgment }}</dd>
            </div>
            <div class="passage">
              <dt>{{ copy.commentary }}</dt>
              <dd>{{ hexagram.commentary }}</dd>
            </div>
            <div class="passage">
              <dt>{{ copy.image }}</dt>
              <dd>{{ hexagram.image }}</dd>
            </div>
          </dl>
        </section>

        <section class="line-text" aria-labelledby="line-text">
          <h2 id="line-text">{{ copy.lineText }}</h2>
          <dl>
            <div
              v-for="(line, position) in hexagram.lines"
              :key="position"
              class="passage"
              :class="{ active: activeLine === position }"
            >
              <dt>{{ line.passage.text }}</dt>
              <dd><span class="passage-label">{{ copy.lineImage }}</span>{{ line.passage.image }}</dd>
            </div>
            <div v-if="hexagram.extra" class="passage">
              <dt>{{ hexagram.extra.text }}</dt>
              <dd><span class="passage-label">{{ copy.lineImage }}</span>{{ hexagram.extra.image }}</dd>
            </div>
          </dl>
        </section>
        <p class="edition">{{ copy.source }}</p>
      </article>
    </div>
  </main>

  <p class="visually-hidden" role="status">{{ announcement }}</p>
</template>

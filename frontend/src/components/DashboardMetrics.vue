<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { isAxiosError } from 'axios'
import {
  obterRelatorioDesempenho,
  obterRelatorioEstoque,
  obterRelatorioFaturamento,
} from '@/services/relatorios.service'

const indicadores = ref<{
  faturamento: number
  vendas: number
  veiculosDisponiveis: number
  comissoes: number
} | null>(null)
const carregando = ref(false)
const erro = ref('')

function mensagemErro(error: unknown): string {
  if (isAxiosError(error)) {
    const message = error.response?.data?.message
    if (typeof message === 'string') return message
    if (Array.isArray(message) && message.every((item) => typeof item === 'string')) {
      return message.join(' ')
    }
  }
  if (error instanceof Error && error.message) return error.message
  return 'Não foi possível carregar os indicadores. Tente novamente.'
}

async function carregarIndicadores() {
  carregando.value = true
  erro.value = ''

  try {
    const [faturamento, estoque, desempenho] = await Promise.all([
      obterRelatorioFaturamento(),
      obterRelatorioEstoque(),
      obterRelatorioDesempenho(),
    ])

    indicadores.value = {
      faturamento: faturamento.reduce((total, linha) => total + Number(linha.faturamento_total), 0),
      vendas: faturamento.reduce((total, linha) => total + Number(linha.quantidade_vendas), 0),
      veiculosDisponiveis: estoque
        .filter((linha) => linha.status === 'disponivel')
        .reduce((total, linha) => total + linha.quantidade_veiculos, 0),
      comissoes: desempenho.reduce((total, linha) => total + Number(linha.comissao_total), 0),
    }
  } catch (error) {
    erro.value = mensagemErro(error)
  } finally {
    carregando.value = false
  }
}

function moeda(valor: number): string {
  return new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' }).format(valor)
}

function numero(valor: number): string {
  return new Intl.NumberFormat('pt-BR').format(valor)
}

onMounted(() => {
  void carregarIndicadores()
})
</script>

<template>
  <section class="dashboard-metrics" aria-labelledby="dashboard-metrics-title">
    <header class="dashboard-section-heading">
      <div>
        <span class="eyebrow">EM NÚMEROS</span>
        <h2 id="dashboard-metrics-title">Visão geral</h2>
      </div>
      <span class="dashboard-metrics-note">Dados dos relatórios disponíveis</span>
    </header>

    <p v-if="erro" class="alert alert--error dashboard-metrics-error" role="alert">
      {{ erro }}
      <button class="inline-retry" type="button" :disabled="carregando" @click="carregarIndicadores">
        Tentar novamente
      </button>
    </p>
    <p v-else-if="carregando" class="loading-state dashboard-metrics-state" role="status">
      <span class="spinner" aria-hidden="true"></span>
      Atualizando indicadores...
    </p>

    <div v-else-if="indicadores" class="dashboard-metric-grid">
      <article class="dashboard-metric dashboard-metric--featured">
        <span class="dashboard-metric-label">Faturamento</span>
        <strong>{{ moeda(indicadores.faturamento) }}</strong>
        <span class="dashboard-metric-caption">Período disponível no relatório</span>
      </article>
      <article class="dashboard-metric">
        <span class="dashboard-metric-label">Vendas registradas</span>
        <strong>{{ numero(indicadores.vendas) }}</strong>
        <span class="dashboard-metric-caption">Período disponível no relatório</span>
      </article>
      <article class="dashboard-metric">
        <span class="dashboard-metric-label">Veículos disponíveis</span>
        <strong>{{ numero(indicadores.veiculosDisponiveis) }}</strong>
        <span class="dashboard-metric-caption">Posição atual do estoque</span>
      </article>
      <article class="dashboard-metric">
        <span class="dashboard-metric-label">Comissões</span>
        <strong>{{ moeda(indicadores.comissoes) }}</strong>
        <span class="dashboard-metric-caption">Período disponível no relatório</span>
      </article>
    </div>
  </section>
</template>

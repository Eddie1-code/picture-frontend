<template>
  <div class="space-rank-analyze">
    <a-card title="空间使用排行分析">
      <v-chart :option="options" style="height: 320px" />
    </a-card>
  </div>
</template>

<script setup lang="ts">
import { getSpaceRankAnalyzeUsingPost } from '@/api/spaceAnalyzeController.ts'
import { computed, ref, watchEffect } from 'vue'
import { message } from 'ant-design-vue'
import VChart from "vue-echarts";
import "echarts";

interface Props {
  queryAll?: boolean
  queryPublic?: boolean
  spaceId?: string
}

const props = withDefaults(defineProps<Props>(), {
  queryAll: false,
  queryPublic: false,
})

const loading = ref(false)

// 图表数据
const dataList = ref<API.Space[]>([])

/**
 * 加载数据
 */
const fetchData = async () => {
  loading.value = true
  // 后端 SpaceRankAnalyzeRequest 只有 topN，并未 extends SpaceAnalyzeRequest，
  // 所以 queryAll / queryPublic / spaceId 传过去会被 Jackson 静默丢弃。
  // 这里不再传这三个字段，避免造成「传了就会生效」的误解。
  // 如需按空间维度取 Top N，需后端让该 DTO 继承 SpaceAnalyzeRequest。
  const res = await getSpaceRankAnalyzeUsingPost({
    topN: 10, // 获取前 10 名(可调整，默认为10)
  })
  if (res.data.code === 0) {
    dataList.value = res.data.data ?? []
  } else {
    message.error('获取数据失败，' + res.data.message)
  }
  loading.value = false
}
/**
 * 监听变量，改变时触发数据的重新加载
 */
watchEffect(() => {
  fetchData()
})

// 图表选项
const options = computed(() => {
  const spaceNames = dataList.value.map((item) => item.spaceName)
  const usageData = dataList.value.map((item) => ((item.totalSize ?? 0) / (1024 * 1024)).toFixed(2)) // 转为 MB

  return {
    tooltip: { trigger: 'axis' },
    xAxis: {
      type: 'category',
      data: spaceNames,
    },
    yAxis: {
      type: 'value',
      name: '空间使用量 (MB)',
    },
    series: [
      {
        name: '空间使用量 (MB)',
        type: 'bar',
        data: usageData,
        itemStyle: {
          color: '#5470C6', // 自定义柱状图颜色
        },
      },
    ],
  }
})
</script>

<style scoped></style>

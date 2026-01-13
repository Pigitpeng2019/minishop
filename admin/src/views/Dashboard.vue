<template>
  <div class="dashboard">
    <!-- 统计卡片 -->
    <el-row :gutter="20" style="margin-bottom: 20px;">
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #409EFF;">
              <el-icon><ShoppingCart /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">总订单数</div>
              <div class="stat-value">{{ overview.totalOrders }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #67C23A;">
              <el-icon><Money /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">总销售额</div>
              <div class="stat-value">¥{{ formatMoney(overview.totalSales) }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #E6A23C;">
              <el-icon><User /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">总用户数</div>
              <div class="stat-value">{{ overview.totalUsers }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
      <el-col :span="6">
        <el-card class="stat-card">
          <div class="stat-content">
            <div class="stat-icon" style="background: #F56C6C;">
              <el-icon><Goods /></el-icon>
            </div>
            <div class="stat-info">
              <div class="stat-label">总商品数</div>
              <div class="stat-value">{{ overview.totalProducts }}</div>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 今日数据 -->
    <el-row :gutter="20" style="margin-bottom: 20px;">
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>今日订单数</span>
              <el-tag type="success">{{ overview.todayOrders }}</el-tag>
            </div>
          </template>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card>
          <template #header>
            <div class="card-header">
              <span>今日销售额</span>
              <el-tag type="success">¥{{ formatMoney(overview.todaySales) }}</el-tag>
            </div>
          </template>
        </el-card>
      </el-col>
    </el-row>

    <!-- 待处理任务 -->
    <el-card style="margin-bottom: 20px;">
      <template #header>
        <span>待处理任务</span>
      </template>
      <el-row :gutter="20">
        <el-col :span="12">
          <div class="task-item">
            <div class="task-label">待发货订单</div>
            <div class="task-value">{{ overview.pendingOrders }}</div>
          </div>
        </el-col>
        <el-col :span="12">
          <div class="task-item">
            <div class="task-label">待审核退款</div>
            <div class="task-value">{{ overview.pendingRefunds }}</div>
          </div>
        </el-col>
      </el-row>
    </el-card>

    <!-- 图表区域 -->
    <el-row :gutter="20">
      <el-col :span="12">
        <el-card v-loading="salesTrendLoading">
          <template #header>
            <div class="card-header">
              <span>销售趋势（近7天）</span>
              <el-select v-model="trendDays" size="small" @change="loadSalesTrend">
                <el-option label="近7天" :value="7" />
                <el-option label="近30天" :value="30" />
                <el-option label="近90天" :value="90" />
              </el-select>
            </div>
          </template>
          <div ref="salesTrendChart" style="height: 300px;"></div>
        </el-card>
      </el-col>
      <el-col :span="12">
        <el-card v-loading="orderStatusLoading">
          <template #header>
            <span>订单状态分布</span>
          </template>
          <div ref="orderStatusChart" style="height: 300px;"></div>
        </el-card>
      </el-col>
    </el-row>

    <!-- 商品排行 -->
    <el-card style="margin-top: 20px;" v-loading="productRankingLoading">
      <template #header>
        <span>商品销量排行（TOP 10）</span>
      </template>
      <el-table :data="productRanking" style="width: 100%">
        <el-table-column type="index" label="排名" width="80" />
        <el-table-column label="商品" width="300">
          <template #default="{ row }">
            <div class="product-cell">
              <el-image :src="row.cover_image" style="width: 50px; height: 50px; margin-right: 10px;" fit="cover" />
              <span>{{ row.title }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="price" label="单价" width="100">
          <template #default="{ row }">¥{{ row.price }}</template>
        </el-table-column>
        <el-table-column prop="total_quantity" label="销量" width="100" />
        <el-table-column prop="order_count" label="订单数" width="100" />
        <el-table-column prop="total_sales" label="销售额" width="120">
          <template #default="{ row }">¥{{ formatMoney(row.total_sales) }}</template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 用户排行 -->
    <el-card style="margin-top: 20px;" v-loading="userRankingLoading">
      <template #header>
        <span>消费用户排行（TOP 10）</span>
      </template>
      <el-table :data="userRanking" style="width: 100%">
        <el-table-column type="index" label="排名" width="80" />
        <el-table-column label="用户" width="250">
          <template #default="{ row }">
            <div class="user-cell">
              <el-avatar :src="row.avatar" style="margin-right: 10px;" />
              <span>{{ row.nickname }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="order_count" label="订单数" width="100" />
        <el-table-column prop="total_spent" label="消费金额" width="150">
          <template #default="{ row }">¥{{ formatMoney(row.total_spent) }}</template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
import { ref, onMounted, onBeforeUnmount } from 'vue'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'
import request from '../utils/request'

const overview = ref({
  totalOrders: 0,
  totalSales: 0,
  totalUsers: 0,
  totalProducts: 0,
  pendingOrders: 0,
  pendingRefunds: 0,
  todayOrders: 0,
  todaySales: 0
})

const trendDays = ref(7)
const salesTrendLoading = ref(false)
const salesTrendData = ref([])
const orderStatusLoading = ref(false)
const orderStatusData = ref([])
const productRankingLoading = ref(false)
const productRanking = ref([])
const userRankingLoading = ref(false)
const userRanking = ref([])

const salesTrendChart = ref(null)
const orderStatusChart = ref(null)
let salesTrendChartInstance = null
let orderStatusChartInstance = null

const formatMoney = (value) => {
  const num = parseFloat(value) || 0
  return num.toFixed(2)
}

const loadOverview = async () => {
  try {
    const res = await request.get('/admin/statistics/overview')
    if (res.success) {
      overview.value = res.data
    }
  } catch (error) {
    console.error('加载统计数据失败:', error)
  }
}

const loadSalesTrend = async () => {
  salesTrendLoading.value = true
  try {
    const res = await request.get('/admin/statistics/sales-trend', {
      params: { days: trendDays.value }
    })
    if (res.success) {
      salesTrendData.value = res.data
      renderSalesTrendChart()
    }
  } catch (error) {
    console.error('加载销售趋势失败:', error)
  } finally {
    salesTrendLoading.value = false
  }
}

const loadOrderStatus = async () => {
  orderStatusLoading.value = true
  try {
    const res = await request.get('/admin/statistics/order-status')
    if (res.success) {
      orderStatusData.value = res.data
      renderOrderStatusChart()
    }
  } catch (error) {
    console.error('加载订单状态分布失败:', error)
  } finally {
    orderStatusLoading.value = false
  }
}

const loadProductRanking = async () => {
  productRankingLoading.value = true
  try {
    const res = await request.get('/admin/statistics/product-ranking', {
      params: { limit: 10 }
    })
    if (res.success) {
      productRanking.value = res.data
    }
  } catch (error) {
    console.error('加载商品排行失败:', error)
  } finally {
    productRankingLoading.value = false
  }
}

const loadUserRanking = async () => {
  userRankingLoading.value = true
  try {
    const res = await request.get('/admin/statistics/user-ranking', {
      params: { limit: 10 }
    })
    if (res.success) {
      userRanking.value = res.data
    }
  } catch (error) {
    console.error('加载用户排行失败:', error)
  } finally {
    userRankingLoading.value = false
  }
}

const renderSalesTrendChart = () => {
  if (!salesTrendChart.value) return

  if (salesTrendChartInstance) {
    salesTrendChartInstance.dispose()
  }

  salesTrendChartInstance = echarts.init(salesTrendChart.value)

  const dates = salesTrendData.value.map(item => item.date.slice(5))
  const orderCounts = salesTrendData.value.map(item => item.order_count)
  const salesAmounts = salesTrendData.value.map(item => item.sales_amount)

  salesTrendChartInstance.setOption({
    tooltip: {
      trigger: 'axis',
      axisPointer: {
        type: 'cross'
      }
    },
    legend: {
      data: ['订单数', '销售额']
    },
    grid: {
      left: '3%',
      right: '4%',
      bottom: '3%',
      containLabel: true
    },
    xAxis: {
      type: 'category',
      data: dates
    },
    yAxis: [
      {
        type: 'value',
        name: '订单数',
        position: 'left'
      },
      {
        type: 'value',
        name: '销售额',
        position: 'right'
      }
    ],
    series: [
      {
        name: '订单数',
        type: 'line',
        data: orderCounts,
        smooth: true
      },
      {
        name: '销售额',
        type: 'line',
        yAxisIndex: 1,
        data: salesAmounts,
        smooth: true
      }
    ]
  })
}

const renderOrderStatusChart = () => {
  if (!orderStatusChart.value) return

  if (orderStatusChartInstance) {
    orderStatusChartInstance.dispose()
  }

  orderStatusChartInstance = echarts.init(orderStatusChart.value)

  const statusData = orderStatusData.value.map(item => ({
    name: item.statusName,
    value: item.count
  }))

  orderStatusChartInstance.setOption({
    tooltip: {
      trigger: 'item'
    },
    legend: {
      orient: 'vertical',
      left: 'left'
    },
    series: [
      {
        name: '订单状态',
        type: 'pie',
        radius: '50%',
        data: statusData,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.5)'
          }
        }
      }
    ]
  })
}

onMounted(() => {
  loadOverview()
  loadSalesTrend()
  loadOrderStatus()
  loadProductRanking()
  loadUserRanking()

  window.addEventListener('resize', () => {
    salesTrendChartInstance?.resize()
    orderStatusChartInstance?.resize()
  })
})

onBeforeUnmount(() => {
  salesTrendChartInstance?.dispose()
  orderStatusChartInstance?.dispose()
})
</script>

<style scoped>
.dashboard {
  padding: 20px;
}

.stat-card {
  cursor: pointer;
  transition: all 0.3s;
}

.stat-card:hover {
  transform: translateY(-5px);
  box-shadow: 0 2px 12px 0 rgba(0, 0, 0, 0.1);
}

.stat-content {
  display: flex;
  align-items: center;
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-right: 20px;
  color: white;
  font-size: 24px;
}

.stat-info {
  flex: 1;
}

.stat-label {
  color: #909399;
  font-size: 14px;
  margin-bottom: 5px;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #303133;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.task-item {
  padding: 20px;
  background: #f5f7fa;
  border-radius: 4px;
  text-align: center;
}

.task-label {
  color: #909399;
  margin-bottom: 10px;
}

.task-value {
  font-size: 32px;
  font-weight: bold;
  color: #409EFF;
}

.product-cell, .user-cell {
  display: flex;
  align-items: center;
}
</style>

<template>
  <div class="orders">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>订单列表</span>
          <div>
            <el-select
              v-model="statusFilter"
              placeholder="订单状态"
              style="width: 150px; margin-right: 10px;"
              @change="loadOrders"
            >
              <el-option label="全部" value="" />
              <el-option label="待付款" :value="0" />
              <el-option label="待发货" :value="1" />
              <el-option label="待收货" :value="2" />
              <el-option label="已完成" :value="3" />
              <el-option label="已取消" :value="4" />
            </el-select>
            <el-button type="primary" @click="loadOrders">刷新</el-button>
          </div>
        </div>
      </template>

      <el-table :data="orders" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="order_no" label="订单号" width="180" />
        <el-table-column label="收货地址" width="250">
          <template #default="{ row }">
            {{ formatAddress(row.address) }}
          </template>
        </el-table-column>
        <el-table-column label="订单金额" width="120">
          <template #default="{ row }">
            <span style="color: #f56c6c; font-weight: bold;">¥{{ row.pay_amount }}</span>
          </template>
        </el-table-column>
        <el-table-column label="优惠金额" width="120">
          <template #default="{ row }">
            <span v-if="row.discount_amount > 0" style="color: #67c23a;">-¥{{ row.discount_amount }}</span>
            <span v-else>-</span>
          </template>
        </el-table-column>
        <el-table-column prop="status" label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button size="small" @click="handleDetail(row)">详情</el-button>
            <el-button
              v-if="row.status === 1"
              size="small"
              type="primary"
              @click="handleShip(row)"
            >
              发货
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <el-pagination
        v-model:current-page="currentPage"
        v-model:page-size="pageSize"
        :total="total"
        :page-sizes="[10, 20, 50, 100]"
        layout="total, sizes, prev, pager, next, jumper"
        @current-change="loadOrders"
        @size-change="loadOrders"
        style="margin-top: 20px; justify-content: flex-end;"
      />
    </el-card>

    <!-- 订单详情对话框 -->
    <el-dialog v-model="detailVisible" title="订单详情" width="800px">
      <div v-if="currentOrder">
        <el-descriptions :column="2" border>
          <el-descriptions-item label="订单号">{{ currentOrder.order_no }}</el-descriptions-item>
          <el-descriptions-item label="订单状态">
            <el-tag :type="getStatusType(currentOrder.status)">
              {{ getStatusText(currentOrder.status) }}
            </el-tag>
          </el-descriptions-item>
          <el-descriptions-item label="订单金额">¥{{ currentOrder.total_amount }}</el-descriptions-item>
          <el-descriptions-item label="优惠金额">¥{{ currentOrder.discount_amount }}</el-descriptions-item>
          <el-descriptions-item label="实付金额">¥{{ currentOrder.pay_amount }}</el-descriptions-item>
          <el-descriptions-item label="创建时间">{{ currentOrder.created_at }}</el-descriptions-item>
          <el-descriptions-item label="收货人" :span="2">
            {{ formatAddress(currentOrder.address) }}
          </el-descriptions-item>
          <el-descriptions-item label="备注" :span="2">
            {{ currentOrder.remark || '无' }}
          </el-descriptions-item>
        </el-descriptions>

        <h4 style="margin: 20px 0;">商品明细</h4>
        <el-table :data="currentOrder.items" style="width: 100%">
          <el-table-column prop="product_title" label="商品名称" />
          <el-table-column prop="sku_info" label="规格" width="120" />
          <el-table-column label="价格" width="100">
            <template #default="{ row }">¥{{ row.price }}</template>
          </el-table-column>
          <el-table-column prop="quantity" label="数量" width="80" />
          <el-table-column label="小计" width="100">
            <template #default="{ row }">¥{{ row.price * row.quantity }}</template>
          </el-table-column>
        </el-table>
      </div>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage } from 'element-plus'
import request from '../utils/request'

const loading = ref(false)
const orders = ref([])
const statusFilter = ref('')
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)

const detailVisible = ref(false)
const currentOrder = ref(null)

const getStatusText = (status) => {
  const map = {
    0: '待付款',
    1: '待发货',
    2: '待收货',
    3: '已完成',
    4: '已取消'
  }
  return map[status] || '未知'
}

const getStatusType = (status) => {
  const map = {
    0: 'warning',
    1: 'primary',
    2: 'info',
    3: 'success',
    4: 'info'
  }
  return map[status] || 'info'
}

const formatAddress = (addressStr) => {
  if (!addressStr) return ''
  try {
    const address = JSON.parse(addressStr)
    return `${address.province}${address.city}${address.district}${address.address} ${address.receiver} ${address.phone}`
  } catch {
    return addressStr
  }
}

const loadOrders = async () => {
  loading.value = true
  try {
    // 构建请求参数，空字符串转为undefined
    const params = {
      page: currentPage.value,
      pageSize: pageSize.value,
      all: true // 管理后台需要获取所有订单
    }
    if (statusFilter.value !== '' && statusFilter.value !== null && statusFilter.value !== undefined) {
      params.status = statusFilter.value
    }
    
    console.log('加载订单，参数:', params)
    const res = await request.get('/orders', { params })
    console.log('订单响应:', res)
    
    if (res.code === 0 && res.data) {
      orders.value = res.data.list || []
      total.value = res.data.total || 0
      console.log('订单加载成功，数量:', orders.value.length)
    } else {
      console.error('订单加载失败:', res)
      ElMessage.error(res.message || '加载订单失败')
    }
  } catch (error) {
    console.error('加载订单失败:', error)
    ElMessage.error(error.message || '加载订单失败')
  } finally {
    loading.value = false
  }
}

const handleDetail = async (row) => {
  try {
    const res = await request.get(`/admin/orders/${row.id}`)
    if (res.data) {
      currentOrder.value = res.data
      detailVisible.value = true
    }
  } catch (error) {
    console.error('加载订单详情失败:', error)
  }
}

const handleShip = (row) => {
  ElMessage.success('发货功能开发中')
}

onMounted(() => {
  loadOrders()
})
</script>

<style scoped>
.orders {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

:deep(.el-pagination) {
  display: flex;
  justify-content: flex-end;
}
</style>

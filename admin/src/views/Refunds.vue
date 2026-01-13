<template>
  <div class="refunds">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>退款/售后管理</span>
          <el-button @click="loadRefunds">刷新</el-button>
        </div>
      </template>

      <!-- 搜索栏 -->
      <div class="search-bar">
        <el-input
          v-model="searchKeyword"
          placeholder="搜索订单号或用户昵称"
          clearable
          style="width: 300px; margin-right: 10px;"
          @keyup.enter="loadRefunds"
        />
        <el-select v-model="statusFilter" placeholder="状态筛选" clearable style="width: 150px; margin-right: 10px;">
          <el-option label="全部" value="" />
          <el-option label="待审核" :value="0" />
          <el-option label="审核通过" :value="1" />
          <el-option label="审核拒绝" :value="2" />
          <el-option label="退款成功" :value="3" />
          <el-option label="退款失败" :value="4" />
        </el-select>
        <el-button type="primary" @click="loadRefunds">搜索</el-button>
      </div>

      <el-table :data="refunds" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="order_no" label="订单号" width="180" />
        <el-table-column prop="nickname" label="用户" width="120" />
        <el-table-column prop="phone" label="手机号" width="130" />
        <el-table-column label="类型" width="100">
          <template #default="{ row }">
            <el-tag :type="row.type === 0 ? 'warning' : 'danger'">
              {{ row.type === 0 ? '仅退款' : '退货退款' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="退款金额" width="100">
          <template #default="{ row }">¥{{ row.refund_amount }}</template>
        </el-table-column>
        <el-table-column prop="reason" label="退款原因" width="150" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="getStatusType(row.status)">
              {{ getStatusText(row.status) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="申请时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleDetail(row)">详情</el-button>
            <el-button
              v-if="row.status === 0"
              size="small"
              type="success"
              @click="handleAudit(row, 1)"
            >
              通过
            </el-button>
            <el-button
              v-if="row.status === 0"
              size="small"
              type="danger"
              @click="handleAudit(row, 2)"
            >
              拒绝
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
        @current-change="loadRefunds"
        @size-change="loadRefunds"
        style="margin-top: 20px; justify-content: flex-end;"
      />
    </el-card>

    <!-- 退款详情对话框 -->
    <el-dialog v-model="detailDialogVisible" title="退款详情" width="800px">
      <el-descriptions v-if="currentRefund" :column="2" border>
        <el-descriptions-item label="退款ID">{{ currentRefund.id }}</el-descriptions-item>
        <el-descriptions-item label="订单号">{{ currentRefund.order_no }}</el-descriptions-item>
        <el-descriptions-item label="用户昵称">{{ currentRefund.nickname }}</el-descriptions-item>
        <el-descriptions-item label="手机号">{{ currentRefund.phone }}</el-descriptions-item>
        <el-descriptions-item label="类型">
          {{ currentRefund.type === 0 ? '仅退款' : '退货退款' }}
        </el-descriptions-item>
        <el-descriptions-item label="退款金额">¥{{ currentRefund.refund_amount }}</el-descriptions-item>
        <el-descriptions-item label="退款原因">{{ currentRefund.reason }}</el-descriptions-item>
        <el-descriptions-item label="申请时间">{{ currentRefund.created_at }}</el-descriptions-item>
        <el-descriptions-item label="状态" :span="2">
          <el-tag :type="getStatusType(currentRefund.status)">
            {{ getStatusText(currentRefund.status) }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="商品名称">{{ currentRefund.product_title }}</el-descriptions-item>
        <el-descriptions-item label="SKU">{{ currentRefund.sku_info || '-' }}</el-descriptions-item>
        <el-descriptions-item label="数量">{{ currentRefund.quantity }}</el-descriptions-item>
        <el-descriptions-item label="商品图片" :span="2">
          <el-image :src="currentRefund.cover_image" style="width: 80px; height: 80px;" fit="cover" />
        </el-descriptions-item>
        <el-descriptions-item label="说明" :span="2">{{ currentRefund.remark || '-' }}</el-descriptions-item>
        <el-descriptions-item label="管理员备注" :span="2">
          {{ currentRefund.admin_remark || '-' }}
        </el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailDialogVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <!-- 审核对话框 -->
    <el-dialog v-model="auditDialogVisible" :title="auditTitle" width="600px">
      <el-form :model="auditForm" label-width="100px">
        <el-form-item label="审核结果">
          <el-radio-group v-model="auditForm.status" disabled>
            <el-radio :value="1">审核通过</el-radio>
            <el-radio :value="2">审核拒绝</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="管理员备注">
          <el-input
            v-model="auditForm.admin_remark"
            type="textarea"
            :rows="4"
            placeholder="请输入审核备注"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="auditDialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmAudit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '../utils/request'

const loading = ref(false)
const refunds = ref([])
const currentPage = ref(1)
const pageSize = ref(10)
const total = ref(0)
const searchKeyword = ref('')
const statusFilter = ref('')
const detailDialogVisible = ref(false)
const auditDialogVisible = ref(false)
const auditTitle = ref('')
const currentRefund = ref(null)
const auditForm = ref({
  id: null,
  status: 0,
  admin_remark: ''
})

const loadRefunds = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/refunds', {
      params: {
        page: currentPage.value,
        pageSize: pageSize.value,
        keyword: searchKeyword.value,
        status: statusFilter.value
      }
    })

    if (res.success) {
      refunds.value = res.data.list
      total.value = res.data.total
    } else {
      ElMessage.error(res.message || '获取退款列表失败')
    }
  } catch (error) {
    console.error('加载退款列表失败:', error)
    ElMessage.error('加载退款列表失败')
  } finally {
    loading.value = false
  }
}

const handleDetail = async (row) => {
  try {
    const res = await request.get(`/admin/refunds/${row.id}`)
    if (res.success) {
      currentRefund.value = res.data
      detailDialogVisible.value = true
    } else {
      ElMessage.error(res.message || '获取退款详情失败')
    }
  } catch (error) {
    console.error('获取退款详情失败:', error)
    ElMessage.error('获取退款详情失败')
  }
}

const handleAudit = (row, status) => {
  auditTitle.value = status === 1 ? '审核通过' : '审核拒绝'
  auditForm.value = {
    id: row.id,
    status,
    admin_remark: ''
  }
  auditDialogVisible.value = true
}

const confirmAudit = async () => {
  try {
    const res = await request.put(`/admin/refunds/${auditForm.value.id}`, auditForm.value)
    if (res.success) {
      ElMessage.success(res.message || '审核成功')
      auditDialogVisible.value = false
      loadRefunds()
    } else {
      ElMessage.error(res.message || '审核失败')
    }
  } catch (error) {
    console.error('审核失败:', error)
    ElMessage.error('审核失败')
  }
}

const getStatusType = (status) => {
  const typeMap = {
    0: 'warning',
    1: 'success',
    2: 'danger',
    3: 'success',
    4: 'danger'
  }
  return typeMap[status] || 'info'
}

const getStatusText = (status) => {
  const textMap = {
    0: '待审核',
    1: '审核通过',
    2: '审核拒绝',
    3: '退款成功',
    4: '退款失败'
  }
  return textMap[status] || '未知'
}

onMounted(() => {
  loadRefunds()
})
</script>

<style scoped>
.refunds {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-bar {
  margin-bottom: 20px;
  display: flex;
  align-items: center;
}

:deep(.el-pagination) {
  display: flex;
  justify-content: flex-end;
}
</style>

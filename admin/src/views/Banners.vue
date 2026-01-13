<template>
  <div class="banners">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>轮播图列表</span>
          <el-button type="primary" @click="dialogVisible = true">添加轮播图</el-button>
        </div>
      </template>

      <el-table :data="banners" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column label="图片" width="200">
          <template #default="{ row }">
            <el-image
              :src="row.image"
              fit="cover"
              style="width: 180px; height: 80px; border-radius: 4px;"
            />
          </template>
        </el-table-column>
        <el-table-column label="跳转类型" width="120">
          <template #default="{ row }">
            <el-tag :type="row.link_type === 'product' ? 'success' : 'info'">
              {{ row.link_type === 'product' ? '商品' : '其他' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="link_value" label="跳转链接" />
        <el-table-column prop="sort_order" label="排序" width="100" />
        <el-table-column label="状态" width="100">
          <template #default="{ row }">
            <el-tag :type="row.status === 1 ? 'success' : 'info'">
              {{ row.status === 1 ? '启用' : '禁用' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200">
          <template #default="{ row }">
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button
              size="small"
              :type="row.status === 1 ? 'warning' : 'success'"
              @click="handleToggleStatus(row)"
            >
              {{ row.status === 1 ? '禁用' : '启用' }}
            </el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 添加/编辑轮播图对话框 -->
    <el-dialog
      v-model="dialogVisible"
      :title="isEdit ? '编辑轮播图' : '添加轮播图'"
      width="600px"
    >
      <el-form :model="form" label-width="100px">
        <el-form-item label="图片URL">
          <el-input v-model="form.image" placeholder="请输入图片URL" />
        </el-form-item>
        <el-form-item label="跳转类型">
          <el-select v-model="form.link_type" placeholder="请选择跳转类型">
            <el-option label="商品详情" value="product" />
            <el-option label="自定义链接" value="url" />
            <el-option label="不跳转" value="none" />
          </el-select>
        </el-form-item>
        <el-form-item label="跳转链接" v-if="form.link_type !== 'none'">
          <el-input
            v-model="form.link_value"
            :placeholder="form.link_type === 'product' ? '请输入商品ID' : '请输入链接地址'"
          />
        </el-form-item>
        <el-form-item label="排序">
          <el-input-number v-model="form.sort_order" :min="0" />
          <span style="margin-left: 10px; color: #999;">数字越小越靠前</span>
        </el-form-item>
        <el-form-item label="状态">
          <el-radio-group v-model="form.status">
            <el-radio :value="1">启用</el-radio>
            <el-radio :value="0">禁用</el-radio>
          </el-radio-group>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="handleSubmit">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '../utils/request'

const loading = ref(false)
const banners = ref([])

const dialogVisible = ref(false)
const isEdit = ref(false)
const form = ref({
  id: null,
  image: '',
  link_type: 'product',
  link_value: '',
  sort_order: 0,
  status: 1
})

const loadBanners = async () => {
  loading.value = true
  try {
    const res = await request.get('/home/banner')
    if (res.data) {
      banners.value = res.data || []
    }
  } catch (error) {
    console.error('加载轮播图失败:', error)
  } finally {
    loading.value = false
  }
}

const handleEdit = (row) => {
  isEdit.value = true
  form.value = { ...row }
  dialogVisible.value = true
}

const handleToggleStatus = (row) => {
  ElMessage.success('状态切换功能开发中')
}

const handleDelete = (row) => {
  ElMessageBox.confirm('确定删除该轮播图吗？', '提示', {
    type: 'warning'
  }).then(() => {
    ElMessage.success('删除功能开发中')
  }).catch(() => {})
}

const handleSubmit = () => {
  ElMessage.success('保存功能开发中')
  dialogVisible.value = false
}

onMounted(() => {
  loadBanners()
})
</script>

<style scoped>
.banners {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}
</style>

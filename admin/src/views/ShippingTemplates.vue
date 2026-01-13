<template>
  <div class="shipping-templates">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>运费模板管理</span>
          <el-button type="primary" @click="handleAdd">添加模板</el-button>
        </div>
      </template>

      <el-table :data="templates" style="width: 100%" v-loading="loading">
        <el-table-column prop="id" label="ID" width="80" />
        <el-table-column prop="name" label="模板名称" width="200" />
        <el-table-column label="计费方式" width="120">
          <template #default="{ row }">
            {{ getTypeText(row.type) }}
          </template>
        </el-table-column>
        <el-table-column label="包邮设置" width="200">
          <template #default="{ row }">
            <span v-if="row.default_free">满 ¥{{ row.free_amount }} 包邮</span>
            <span v-else>不包邮</span>
          </template>
        </el-table-column>
        <el-table-column prop="rule_count" label="规则数" width="100" />
        <el-table-column label="默认模板" width="100">
          <template #default="{ row }">
            <el-tag :type="row.is_default ? 'success' : ''">
              {{ row.is_default ? '是' : '否' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="created_at" label="创建时间" width="180" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="{ row }">
            <el-button size="small" @click="handleEdit(row)">编辑</el-button>
            <el-button size="small" type="danger" @click="handleDelete(row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <!-- 添加/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="800px">
      <el-form :model="templateForm" :rules="formRules" ref="templateFormRef" label-width="120px">
        <el-form-item label="模板名称" prop="name">
          <el-input v-model="templateForm.name" placeholder="请输入模板名称" />
        </el-form-item>
        <el-form-item label="计费方式" prop="type">
          <el-radio-group v-model="templateForm.type">
            <el-radio :value="0">按件数</el-radio>
            <el-radio :value="1">按重量</el-radio>
            <el-radio :value="2">按体积</el-radio>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="包邮设置">
          <el-checkbox v-model="templateForm.default_free">开启满额包邮</el-checkbox>
          <el-input-number
            v-if="templateForm.default_free"
            v-model="templateForm.free_amount"
            :min="0"
            :precision="2"
            style="margin-left: 10px;"
          />
          <span v-if="templateForm.default_free" style="margin-left: 10px;">元包邮</span>
        </el-form-item>
        <el-form-item label="默认模板">
          <el-checkbox v-model="templateForm.is_default">设为默认模板</el-checkbox>
        </el-form-item>
        <el-form-item label="运费规则">
          <div v-for="(rule, index) in templateForm.rules" :key="index" class="rule-item">
            <div class="rule-header">
              <span>规则 {{ index + 1 }}</span>
              <el-button
                v-if="templateForm.rules.length > 1"
                size="small"
                type="danger"
                @click="removeRule(index)"
              >
                删除
              </el-button>
            </div>
            <div class="rule-content">
              <div class="rule-row">
                <span>{{ getUnitName(templateForm.type) }}以内：</span>
                <el-input-number
                  v-model="rule.first_unit"
                  :min="1"
                  size="small"
                  style="width: 120px;"
                />
                <el-input-number
                  v-model="rule.first_price"
                  :min="0"
                  :precision="2"
                  size="small"
                  style="width: 120px; margin-left: 10px;"
                />
                <span style="margin-left: 10px;">元</span>
              </div>
              <div class="rule-row">
                <span>每增加：</span>
                <el-input-number
                  v-model="rule.continue_unit"
                  :min="1"
                  size="small"
                  style="width: 120px;"
                />
                <el-input-number
                  v-model="rule.continue_price"
                  :min="0"
                  :precision="2"
                  size="small"
                  style="width: 120px; margin-left: 10px;"
                />
                <span style="margin-left: 10px;">元</span>
              </div>
            </div>
          </div>
          <el-button
            type="primary"
            size="small"
            @click="addRule"
            style="margin-top: 10px;"
          >
            添加规则
          </el-button>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="confirmSave">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import request from '../utils/request'

const loading = ref(false)
const templates = ref([])
const dialogVisible = ref(false)
const dialogTitle = ref('')
const templateFormRef = ref(null)
const templateForm = ref({
  id: null,
  name: '',
  type: 0,
  default_free: false,
  free_amount: 99,
  is_default: false,
  rules: [
    {
      first_unit: 1,
      first_price: 10,
      continue_unit: 1,
      continue_price: 5
    }
  ]
})

const formRules = {
  name: [
    { required: true, message: '请输入模板名称', trigger: 'blur' }
  ]
}

const loadTemplates = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/shipping-templates')
    if (res.success) {
      templates.value = res.data
    } else {
      ElMessage.error(res.message || '获取运费模板失败')
    }
  } catch (error) {
    console.error('加载运费模板失败:', error)
    ElMessage.error('加载运费模板失败')
  } finally {
    loading.value = false
  }
}

const getTypeText = (type) => {
  const map = {
    0: '按件数',
    1: '按重量',
    2: '按体积'
  }
  return map[type] || '未知'
}

const getUnitName = (type) => {
  const map = {
    0: '件数',
    1: '重量(kg)',
    2: '体积(m³)'
  }
  return map[type] || '数量'
}

const handleAdd = () => {
  dialogTitle.value = '添加运费模板'
  templateForm.value = {
    id: null,
    name: '',
    type: 0,
    default_free: false,
    free_amount: 99,
    is_default: false,
    rules: [
      {
        first_unit: 1,
        first_price: 10,
        continue_unit: 1,
        continue_price: 5
      }
    ]
  }
  dialogVisible.value = true
}

const handleEdit = async (row) => {
  dialogTitle.value = '编辑运费模板'
  try {
    const res = await request.get(`/admin/shipping-templates/${row.id}`)
    if (res.success) {
      templateForm.value = {
        id: res.data.id,
        name: res.data.name,
        type: res.data.type,
        default_free: !!res.data.default_free,
        free_amount: res.data.free_amount || 99,
        is_default: !!res.data.is_default,
        rules: res.data.rules.map(rule => ({
          ...rule,
          areas: rule.areas ? JSON.parse(rule.areas) : []
        }))
      }
      dialogVisible.value = true
    } else {
      ElMessage.error(res.message || '获取模板详情失败')
    }
  } catch (error) {
    console.error('获取模板详情失败:', error)
    ElMessage.error('获取模板详情失败')
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除模板"${row.name}"吗？`, '提示', {
    type: 'warning'
  }).then(async () => {
    try {
      const res = await request.delete(`/admin/shipping-templates/${row.id}`)
      if (res.success) {
        ElMessage.success(res.message || '删除成功')
        loadTemplates()
      } else {
        ElMessage.error(res.message || '删除失败')
      }
    } catch (error) {
      console.error('删除模板失败:', error)
      ElMessage.error('删除模板失败')
    }
  }).catch(() => {})
}

const addRule = () => {
  templateForm.value.rules.push({
    first_unit: 1,
    first_price: 10,
    continue_unit: 1,
    continue_price: 5
  })
}

const removeRule = (index) => {
  templateForm.value.rules.splice(index, 1)
}

const confirmSave = async () => {
  if (!templateFormRef.value) return

  try {
    await templateFormRef.value.validate()
  } catch (error) {
    return
  }

  try {
    let res
    const data = {
      ...templateForm.value,
      default_free: templateForm.value.default_free ? 1 : 0,
      is_default: templateForm.value.is_default ? 1 : 0
    }

    if (templateForm.value.id) {
      res = await request.put(`/admin/shipping-templates/${templateForm.value.id}`, data)
    } else {
      res = await request.post('/admin/shipping-templates', data)
    }

    if (res.success) {
      ElMessage.success(res.message || '保存成功')
      dialogVisible.value = false
      loadTemplates()
    } else {
      ElMessage.error(res.message || '保存失败')
    }
  } catch (error) {
    console.error('保存模板失败:', error)
    ElMessage.error('保存模板失败')
  }
}

onMounted(() => {
  loadTemplates()
})
</script>

<style scoped>
.shipping-templates {
  padding: 20px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.rule-item {
  border: 1px solid #dcdfe6;
  border-radius: 4px;
  padding: 15px;
  margin-bottom: 10px;
}

.rule-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 10px;
  font-weight: bold;
}

.rule-content {
  padding-left: 20px;
}

.rule-row {
  display: flex;
  align-items: center;
  margin-bottom: 10px;
}
</style>

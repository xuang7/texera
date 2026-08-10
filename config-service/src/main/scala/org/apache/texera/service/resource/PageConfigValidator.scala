/*
 * Licensed to the Apache Software Foundation (ASF) under one
 * or more contributor license agreements.  See the NOTICE file
 * distributed with this work for additional information
 * regarding copyright ownership.  The ASF licenses this file
 * to you under the Apache License, Version 2.0 (the
 * "License"); you may not use this file except in compliance
 * with the License.  You may obtain a copy of the License at
 *
 *   http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing,
 * software distributed under the License is distributed on an
 * "AS IS" BASIS, WITHOUT WARRANTIES OR CONDITIONS OF ANY
 * KIND, either express or implied.  See the License for the
 * specific language governing permissions and limitations
 * under the License.
 */

package org.apache.texera.service.resource

import com.fasterxml.jackson.databind.{JsonNode, ObjectMapper}

import scala.jdk.CollectionConverters._
import scala.util.Try

/**
  * Structural validation for the page composition settings.
  *
  * These keys differ from every other site setting: their value is a document
  * rather than a scalar, it is served to anonymous visitors, and it drives what
  * the landing and about pages render. Storing a malformed or oversized value
  * would either blank a public page or push megabytes to every visitor, so the
  * write path checks the shape here rather than trusting the client that sent
  * it.
  *
  * The per-block-type field rules live with the block implementations and are
  * enforced when the page is rendered; what this validator guarantees is that
  * the stored document is JSON, is the expected shape, names only known block
  * types, and stays small enough to serve.
  */
object PageConfigValidator {

  /** Settings whose value is a page composition document. */
  val PageConfigKeys: Set[String] = Set("landing_page_blocks", "about_page_blocks")

  /**
    * The document travels inside the anonymous settings payload that every
    * visitor downloads, so it is capped well below what the TEXT column would
    * accept. Images belong in the asset store, not inlined here.
    */
  val MaxBytes: Int = 64 * 1024

  private val KnownBlockTypes: Set[String] =
    Set("content", "stats", "workflow-list", "dataset-list")

  private val MaxBlocks: Int = 50

  private val mapper = new ObjectMapper()

  /** Returns None when the value may be stored, or Some(reason) to reject it. */
  def validate(value: String): Option[String] = {
    if (value.trim.isEmpty) {
      // Empty means "use the layout shipped with the application"; this is what
      // resetting a key produces, so it must stay writable.
      return None
    }
    if (value.getBytes("UTF-8").length > MaxBytes) {
      return Some(s"Page configuration exceeds the ${MaxBytes / 1024} KB limit")
    }

    val parsed = Try(mapper.readTree(value)).toOption
    parsed match {
      case None       => Some("Page configuration is not valid JSON")
      case Some(root) => validateDocument(root)
    }
  }

  private def validateDocument(root: JsonNode): Option[String] = {
    if (!root.isObject) {
      return Some("Page configuration must be a JSON object")
    }
    if (!root.path("schemaVersion").isInt) {
      return Some("Page configuration requires an integer 'schemaVersion'")
    }

    val blocks = root.path("blocks")
    if (!blocks.isArray) {
      return Some("Page configuration requires a 'blocks' array")
    }
    if (blocks.size() > MaxBlocks) {
      return Some(s"Page configuration may not contain more than $MaxBlocks blocks")
    }

    val invalidBlock = blocks.elements().asScala.zipWithIndex.collectFirst {
      case (block, index) if !block.isObject =>
        s"Block $index is not an object"
      case (block, index) if !block.path("type").isTextual =>
        s"Block $index has no 'type'"
      case (block, index) if !KnownBlockTypes.contains(block.path("type").asText()) =>
        s"Block $index has unknown type '${block.path("type").asText()}'"
      case (block, index) if !block.path("config").isObject =>
        s"Block $index has no 'config' object"
    }
    invalidBlock
  }
}
